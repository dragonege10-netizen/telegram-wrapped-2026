import type {
  AnalysisConfig,
  ChatAnalyticsResult,
  NormalizedMessage,
  ParsedChatResult,
  ParticipantStats,
} from '../types/wrapped';
import { buildTimezoneExtractor } from '../parser/telegramParser';
import {
  formatDateKeyRu,
  formatDateKeyShortRu,
  formatNumberRu,
  getFirstWordName,
  getSafePersonName,
  MONTHS_RU_NOM,
  MONTHS_RU_SHORT,
  WEEKDAYS_RU,
} from '../utils/formatters';
import {
  countAllWords,
  extractAddressTerms,
  extractEmojis,
  isLaughterMessage,
  isLoveOrWarmMessage,
  isStopword,
  matchTopics,
  normalizeEmoji,
  stemRuWord,
  tokenizeWords,
} from '../utils/russianNlp';
import { runSemanticAndHumorAnalysis } from './semanticAnalyzer';

const CONVERSATION_GAP_MS = 4 * 60 * 60 * 1000; // 4 hours gap defines a new conversation start

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function daysBetweenDateKeys(startKey: string, endKey: string): number {
  const s = Date.parse(`${startKey}T00:00:00Z`);
  const e = Date.parse(`${endKey}T00:00:00Z`);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.floor((e - s) / 86_400_000) + 1;
}

function nextDateKey(dateKey: string): string {
  const ms = Date.parse(`${dateKey}T12:00:00Z`) + 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function analyzeChat(
  parsed: ParsedChatResult,
  config: AnalysisConfig
): ChatAnalyticsResult {
  const extractTz = buildTimezoneExtractor(config.timezone);

  // Re-normalize timezone parts and filter by selected date range + 2 selected participants
  const filtered: NormalizedMessage[] = [];
  for (const m of parsed.messages) {
    if (m.authorId !== config.personAId && m.authorId !== config.personBId) continue;
    const tz = extractTz(m.timestampMs);
    if (tz.dateKey < config.startDate || tz.dateKey > config.endDate) continue;
    filtered.push({
      ...m,
      year: tz.year,
      monthIndex: tz.monthIndex,
      dayOfMonth: tz.dayOfMonth,
      dayOfWeek: tz.dayOfWeek,
      hour: tz.hour,
      minute: tz.minute,
      dateKey: tz.dateKey,
      monthKey: tz.monthKey,
      timeLabel: tz.timeLabel,
    });
  }

  filtered.sort((a, b) => a.timestampMs - b.timestampMs);

  const nameA = getSafePersonName(config.personAName, 'A', config.privacyMode);
  const nameB = getSafePersonName(config.personBName, 'B', config.privacyMode);

  const initStats = (id: string, name: string): ParticipantStats => ({
    id,
    name,
    shortName: getFirstWordName(name),
    messageCount: 0,
    percentage: 0,
    wordCount: 0,
    charCount: 0,
    avgWordsPerMsg: 0,
    questionCount: 0,
    voiceCount: 0,
    voiceSeconds: 0,
    videoCircleCount: 0,
    videoCircleSeconds: 0,
    photoCount: 0,
    videoFileCount: 0,
    stickerCount: 0,
    gifCount: 0,
    forwardedCount: 0,
    editedCount: 0,
    laughterCount: 0,
    loveCount: 0,
    nightMessages: 0,
    conversationStarts: 0,
    burstCount: 0,
    maxBurstLength: 0,
    medianReplySeconds: null,
    avgReplySeconds: null,
    topWords: [],
    topBigrams: [],
    topEmojis: [],
    topAddresses: [],
    reactionsGiven: 0,
    reactionsReceived: 0,
  });

  const statsA = initStats(config.personAId, nameA);
  const statsB = initStats(config.personBId, nameB);

  type StemBucket = { total: number; forms: Map<string, number> };
  const wordStemMaps = { A: new Map<string, StemBucket>(), B: new Map<string, StemBucket>() };
  const bigramMaps = { A: new Map<string, number>(), B: new Map<string, number>() };
  const emojiMaps = { A: new Map<string, number>(), B: new Map<string, number>() };
  const addrMaps = { A: new Map<string, number>(), B: new Map<string, number>() };
  const replyDelays = { A: [] as number[], B: [] as number[] };

  const globalEmojis = new Map<string, number>();
  const globalStickerEmojis = new Map<string, number>();
  const globalReactions = new Map<string, number>();
  const laughStyles = new Map<string, number>();

  const monthlyMap = new Map<string, { total: number; personA: number; personB: number }>();
  const hourlyArr = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    total: 0,
    personA: 0,
    personB: 0,
  }));
  const dayMap = new Map<
    string,
    { total: number; personA: number; personB: number; bestMsg?: NormalizedMessage }
  >();
  const weekdayCounts = new Array<number>(7).fill(0);
  const activeDaysSet = new Set<string>();

  let totalWords = 0;
  let totalChars = 0;
  let totalMediaCount = 0;
  let totalVoiceAndCirclesSeconds = 0;
  let totalLaughterMessages = 0;
  let totalLoveMessages = 0;
  let workTopicMsgs = 0;
  let longestMsg: {
    authorId: string;
    authorName: string;
    wordCount: number;
    charCount: number;
    dateLabel: string;
    excerpt: string;
  } | null = null;

  let latestNightMsg: NormalizedMessage | null = null;
  let latestNightScore = -1;

  // Burst ("лесенка") tracking: 3+ consecutive messages by same author within 60s
  let curBurstAuthorId = '';
  let curBurstLen = 0;
  let curBurstLastTs = 0;
  const flushBurst = () => {
    if (curBurstLen >= 3) {
      const target = curBurstAuthorId === config.personAId ? statsA : statsB;
      target.burstCount += 1;
      if (curBurstLen > target.maxBurstLength) target.maxBurstLength = curBurstLen;
    }
  };

  for (let i = 0; i < filtered.length; i++) {
    const m = filtered[i];
    const isA = m.authorId === config.personAId;
    const pStats = isA ? statsA : statsB;
    const wStemMap = isA ? wordStemMaps.A : wordStemMaps.B;
    const bMap = isA ? bigramMaps.A : bigramMaps.B;
    const eMap = isA ? emojiMaps.A : emojiMaps.B;
    const aMap = isA ? addrMaps.A : addrMaps.B;

    if (m.authorId === curBurstAuthorId && m.timestampMs - curBurstLastTs <= 60_000) {
      curBurstLen += 1;
    } else {
      flushBurst();
      curBurstAuthorId = m.authorId;
      curBurstLen = 1;
    }
    curBurstLastTs = m.timestampMs;

    pStats.messageCount += 1;
    activeDaysSet.add(m.dateKey);

    const wordsInMsg = countAllWords(m.text);
    pStats.wordCount += wordsInMsg;
    pStats.charCount += m.text.length;
    totalWords += wordsInMsg;
    totalChars += m.text.length;

    if (m.text.includes('?')) {
      pStats.questionCount += 1;
    }

    if (m.isEdited) pStats.editedCount += 1;
    if (m.forwardedFrom) pStats.forwardedCount += 1;

    if (m.isPhoto) {
      pStats.photoCount += 1;
      totalMediaCount += 1;
    }
    if (m.mediaType === 'voice_message') {
      pStats.voiceCount += 1;
      pStats.voiceSeconds += m.durationSeconds;
      totalMediaCount += 1;
      totalVoiceAndCirclesSeconds += m.durationSeconds;
    } else if (m.mediaType === 'video_message') {
      pStats.videoCircleCount += 1;
      pStats.videoCircleSeconds += m.durationSeconds;
      totalMediaCount += 1;
      totalVoiceAndCirclesSeconds += m.durationSeconds;
    } else if (m.mediaType === 'video_file') {
      pStats.videoFileCount += 1;
      totalMediaCount += 1;
    } else if (m.mediaType === 'sticker') {
      pStats.stickerCount += 1;
      totalMediaCount += 1;
      if (m.stickerEmoji) {
        globalStickerEmojis.set(
          m.stickerEmoji,
          (globalStickerEmojis.get(m.stickerEmoji) || 0) + 1
        );
      }
    } else if (m.mediaType === 'animation') {
      pStats.gifCount += 1;
      totalMediaCount += 1;
    }

    // Track longest non-forwarded message
    if (!m.forwardedFrom && wordsInMsg > (longestMsg?.wordCount || 0)) {
      longestMsg = {
        authorId: m.authorId,
        authorName: pStats.shortName,
        wordCount: wordsInMsg,
        charCount: m.text.length,
        dateLabel: formatDateKeyRu(m.dateKey),
        excerpt: m.text.trim(),
      };
    }

    // Laughter & Love
    const laugh = isLaughterMessage(m.text, m.reactions);
    if (laugh.isLaugh) {
      pStats.laughterCount += 1;
      totalLaughterMessages += 1;
      if (laugh.style) {
        laughStyles.set(laugh.style, (laughStyles.get(laugh.style) || 0) + 1);
      }
    }

    const love = isLoveOrWarmMessage(m.text);
    if (love.isExplicitLove) {
      pStats.loveCount += 1;
      totalLoveMessages += 1;
    }
    if (matchTopics(m.text).includes('work_study')) {
      workTopicMsgs += 1;
    }

    // Night hours (00:00 - 05:59)
    if (m.hour >= 0 && m.hour < 6) {
      pStats.nightMessages += 1;
      // "Latest" night message ranked closest to 05:30 AM (deepest night)
      const nightDepth = m.hour * 60 + m.minute;
      if (nightDepth > latestNightScore && m.text.trim().length > 6 && !m.forwardedFrom) {
        latestNightScore = nightDepth;
        latestNightMsg = m;
      }
    }

    // Monthly, hourly, weekday, daily buckets
    const mEntry = monthlyMap.get(m.monthKey) || { total: 0, personA: 0, personB: 0 };
    mEntry.total += 1;
    if (isA) mEntry.personA += 1;
    else mEntry.personB += 1;
    monthlyMap.set(m.monthKey, mEntry);

    hourlyArr[m.hour].total += 1;
    if (isA) hourlyArr[m.hour].personA += 1;
    else hourlyArr[m.hour].personB += 1;

    weekdayCounts[m.dayOfWeek] += 1;

    const dEntry = dayMap.get(m.dateKey) || { total: 0, personA: 0, personB: 0 };
    dEntry.total += 1;
    if (isA) dEntry.personA += 1;
    else dEntry.personB += 1;
    if (
      !dEntry.bestMsg &&
      !m.forwardedFrom &&
      m.text.trim().length > 12 &&
      m.text.trim().length < 130
    ) {
      dEntry.bestMsg = m;
    }
    dayMap.set(m.dateKey, dEntry);

    // Conversation initiator & reply latency
    if (i === 0) {
      pStats.conversationStarts += 1;
    } else {
      const prev = filtered[i - 1];
      const deltaMs = m.timestampMs - prev.timestampMs;
      if (deltaMs >= CONVERSATION_GAP_MS) {
        pStats.conversationStarts += 1;
      } else if (prev.authorId !== m.authorId && deltaMs >= 1000) {
        const delaySec = Math.round(deltaMs / 1000);
        if (isA) replyDelays.A.push(delaySec);
        else replyDelays.B.push(delaySec);
      }
    }

    // Reactions
    for (const r of m.reactions) {
      const em = normalizeEmoji(r.emoji);
      globalReactions.set(em, (globalReactions.get(em) || 0) + r.count);
      pStats.reactionsReceived += r.count;
      for (const reactorId of r.byIds) {
        if (reactorId === config.personAId) statsA.reactionsGiven += 1;
        else if (reactorId === config.personBId) statsB.reactionsGiven += 1;
      }
    }

    // Emojis in text + custom emojis
    const emojis = [...extractEmojis(m.text), ...m.customEmojis];
    for (const em of emojis) {
      eMap.set(em, (eMap.get(em) || 0) + 1);
      globalEmojis.set(em, (globalEmojis.get(em) || 0) + 1);
    }

    // Words, bigrams & addresses (skip forwarded news walls)
    if (!m.forwardedFrom && m.text) {
      const tokens = tokenizeWords(m.text);
      for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
        const w = tokens[tIdx];
        if (!isStopword(w)) {
          const stem = stemRuWord(w);
          let bucket = wStemMap.get(stem);
          if (!bucket) {
            bucket = { total: 0, forms: new Map() };
            wStemMap.set(stem, bucket);
          }
          bucket.total += 1;
          bucket.forms.set(w, (bucket.forms.get(w) || 0) + 1);
        }
        if (tIdx + 1 < tokens.length) {
          const w2 = tokens[tIdx + 1];
          if (!isStopword(w) || !isStopword(w2)) {
            if (w.length >= 2 && w2.length >= 2 && !(isStopword(w) && isStopword(w2))) {
              const bi = `${w} ${w2}`;
              bMap.set(bi, (bMap.get(bi) || 0) + 1);
            }
          }
        }
      }

      for (const term of extractAddressTerms(m.text)) {
        aMap.set(term, (aMap.get(term) || 0) + 1);
      }
    }
  }
  flushBurst();

  const totalMessages = filtered.length || 1;
  statsA.percentage = Math.round((statsA.messageCount / totalMessages) * 1000) / 10;
  statsB.percentage = Math.round((100 - statsA.percentage) * 10) / 10;
  statsA.avgWordsPerMsg =
    statsA.messageCount > 0 ? statsA.wordCount / statsA.messageCount : 0;
  statsB.avgWordsPerMsg =
    statsB.messageCount > 0 ? statsB.wordCount / statsB.messageCount : 0;

  statsA.medianReplySeconds = median(replyDelays.A);
  statsB.medianReplySeconds = median(replyDelays.B);
  statsA.avgReplySeconds =
    replyDelays.A.length > 0
      ? Math.round(replyDelays.A.reduce((s, x) => s + x, 0) / replyDelays.A.length)
      : null;
  statsB.avgReplySeconds =
    replyDelays.B.length > 0
      ? Math.round(replyDelays.B.reduce((s, x) => s + x, 0) / replyDelays.B.length)
      : null;

  const sortMap = <T extends string>(map: Map<T, number>, limit: number) =>
    Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

  const topWordsFromStems = (map: Map<string, StemBucket>, limit: number) =>
    Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, limit)
      .map((b) => {
        const bestForm = Array.from(b.forms.entries()).sort((x, y) => y[1] - x[1])[0]?.[0] || '';
        return { word: bestForm, count: b.total };
      });

  statsA.topWords = topWordsFromStems(wordStemMaps.A, 8);
  statsB.topWords = topWordsFromStems(wordStemMaps.B, 8);
  statsA.topBigrams = sortMap(bigramMaps.A, 5).map(([phrase, count]) => ({ phrase, count }));
  statsB.topBigrams = sortMap(bigramMaps.B, 5).map(([phrase, count]) => ({ phrase, count }));
  statsA.topEmojis = sortMap(emojiMaps.A, 6).map(([emoji, count]) => ({ emoji, count }));
  statsB.topEmojis = sortMap(emojiMaps.B, 6).map(([emoji, count]) => ({ emoji, count }));
  statsA.topAddresses = sortMap(addrMaps.A, 4).map(([term, count]) => ({ term, count }));
  statsB.topAddresses = sortMap(addrMaps.B, 4).map(([term, count]) => ({ term, count }));

  // Build ordered 12 months (or active year months) & 365-day heatmap
  const targetYear = filtered[0]?.year || Number(config.startDate.slice(0, 4)) || 2026;
  const isLeap = (targetYear % 4 === 0 && targetYear % 100 !== 0) || targetYear % 400 === 0;
  const daysInHeatmapYear = isLeap ? 366 : 365;
  const jan1Ms = Date.UTC(targetYear, 0, 1, 12, 0, 0);
  const heatmapValues: number[] = Array.from({ length: daysInHeatmapYear }, (_, dIdx) => {
    const dk = new Date(jan1Ms + dIdx * 86_400_000).toISOString().slice(0, 10);
    return dayMap.get(dk)?.total || 0;
  });
  const monthlyCounts = Array.from({ length: 12 }, (_, idx) => {
    const mk = `${targetYear}-${String(idx + 1).padStart(2, '0')}`;
    const entry = monthlyMap.get(mk) || { total: 0, personA: 0, personB: 0 };
    return {
      monthKey: mk,
      label: MONTHS_RU_NOM[idx],
      shortLabel: MONTHS_RU_SHORT[idx],
      total: entry.total,
      personA: entry.personA,
      personB: entry.personB,
    };
  });

  const bestMonth = [...monthlyCounts].sort((a, b) => b.total - a.total)[0];
  const peakMonth = {
    monthKey: bestMonth.monthKey,
    label: bestMonth.label,
    count: bestMonth.total,
    sharePercent: Math.round((bestMonth.total / totalMessages) * 100),
  };

  // Peak hour & time archetype
  const peakHourObj = [...hourlyArr].sort((a, b) => b.total - a.total)[0];
  const nightTotal = statsA.nightMessages + statsB.nightMessages;
  const nightShare = (nightTotal / totalMessages) * 100;
  const morningTotal = hourlyArr.slice(6, 12).reduce((s, h) => s + h.total, 0);
  const eveningTotal = hourlyArr.slice(18, 24).reduce((s, h) => s + h.total, 0);

  let timeArchetype = {
    title: 'Дневной пульс',
    description: `Главный пик приходится на ${peakHourObj.label} — вы постоянно на связи в разгар дня.`,
  };
  if (nightShare >= 12 || peakHourObj.hour < 4) {
    timeArchetype = {
      title: 'Полуночный клуб',
      description: 'Самое сокровенное у вас начинается тогда, когда остальные давно спят.',
    };
  } else if (eveningTotal > morningTotal * 1.4 && peakHourObj.hour >= 19) {
    timeArchetype = {
      title: 'Вечерние созвоны в тексте',
      description: `После 19:00 чат оживает на максимум — пик активности в ${peakHourObj.label}.`,
    };
  } else if (morningTotal > eveningTotal * 1.2) {
    timeArchetype = {
      title: 'Ранняя кофейная перекличка',
      description: 'Вы заряжаете друг друга энергией с самого утра.',
    };
  }

  // Peak day
  const bestDayEntry = Array.from(dayMap.entries()).sort((a, b) => b[1].total - a[1].total)[0];
  const peakDay = bestDayEntry
    ? {
        dateKey: bestDayEntry[0],
        dateLabel: formatDateKeyRu(bestDayEntry[0]),
        total: bestDayEntry[1].total,
        personA: bestDayEntry[1].personA,
        personB: bestDayEntry[1].personB,
        highlightQuote: bestDayEntry[1].bestMsg
          ? {
              messageId: bestDayEntry[1].bestMsg.id,
              authorId: bestDayEntry[1].bestMsg.authorId,
              authorName:
                bestDayEntry[1].bestMsg.authorId === config.personAId
                  ? statsA.shortName
                  : statsB.shortName,
              text: bestDayEntry[1].bestMsg.text.trim().slice(0, 140),
              dateLabel: formatDateKeyShortRu(bestDayEntry[0]),
              timeLabel: bestDayEntry[1].bestMsg.timeLabel,
            }
          : undefined,
      }
    : {
        dateKey: config.startDate,
        dateLabel: formatDateKeyRu(config.startDate),
        total: 0,
        personA: 0,
        personB: 0,
      };

  // Longest consecutive streak
  const sortedDates = Array.from(activeDaysSet).sort();
  let bestStreak = 0;
  let bestStart = sortedDates[0] || config.startDate;
  let bestEnd = sortedDates[0] || config.endDate;

  let curStreak = 0;
  let curStart = '';
  for (let i = 0; i < sortedDates.length; i++) {
    const d = sortedDates[i];
    if (i === 0 || nextDateKey(sortedDates[i - 1]) !== d) {
      curStreak = 1;
      curStart = d;
    } else {
      curStreak += 1;
    }
    if (curStreak > bestStreak) {
      bestStreak = curStreak;
      bestStart = curStart;
      bestEnd = d;
    }
  }

  // Calls from service events
  const calls = parsed.serviceEvents.filter(
    (e) => e.action === 'phone_call' && e.dateKey >= config.startDate && e.dateKey <= config.endDate
  );
  const totalCallsCount = calls.length;
  const totalCallsSeconds = calls.reduce((s, c) => s + (c.durationSeconds || 0), 0);

  // Weekday averages
  const weekendTotal = weekdayCounts[0] + weekdayCounts[6];
  const weekdayTotal = filtered.length - weekendTotal;
  const busiestWdIdx = weekdayCounts.reduce(
    (best, val, idx, arr) => (val > arr[best] ? idx : best),
    0
  );

  // Actual date boundaries
  const actualStartKey = filtered[0]?.dateKey || config.startDate;
  const actualEndKey = filtered[filtered.length - 1]?.dateKey || config.endDate;
  const isPartialYear = actualEndKey < `${targetYear}-12-31`;
  const totalDaysInPeriod = daysBetweenDateKeys(actualStartKey, actualEndKey);

  const topLaughStyleEntry = sortMap(laughStyles, 1)[0];
  const topLaughStyle = topLaughStyleEntry ? topLaughStyleEntry[0] : 'ахахах';

  const romanticAddrCount =
    (statsA.topAddresses.find((a) => a.term.includes('котик'))?.count || 0) +
    (statsB.topAddresses.find((a) => a.term.includes('котик'))?.count || 0);
  const requestedRel = config.relationshipMode || 'auto';
  const workShare = workTopicMsgs / Math.max(1, filtered.length);
  const resolvedRelationshipMode: 'couple' | 'friends' | 'work' =
    requestedRel === 'auto'
      ? totalLoveMessages >= 5 || romanticAddrCount >= 5
        ? 'couple'
        : workTopicMsgs >= Math.max(8, Math.round(filtered.length * 0.08)) &&
            totalLoveMessages <= 1
          ? 'work'
          : workShare >= 0.14 && totalLoveMessages <= 1
            ? 'work'
            : 'friends'
      : requestedRel;

  const semantic = runSemanticAndHumorAnalysis({
    messages: filtered,
    personA: statsA,
    personB: statsB,
    totalCallsCount,
    totalCallsSeconds,
    topLaughStyle,
    peakHour: peakHourObj.hour,
    longestStreakDays: bestStreak,
    relationshipMode: resolvedRelationshipMode,
  });

  const nightInitiatorName =
    statsA.nightMessages >= statsB.nightMessages ? statsA.shortName : statsB.shortName;

  const totalCircles = statsA.videoCircleCount + statsB.videoCircleCount;
  const totalVoices = statsA.voiceCount + statsB.voiceCount;
  const archetypeLabel =
    totalCircles >= 12
      ? 'МАГИСТРЫ КРУЖКОВ'
      : totalVoices >= 20
        ? 'МАГИСТРЫ ГОЛОСОВЫХ'
        : nightShare >= 18
          ? 'НОЧНЫЕ ФИЛОСОФЫ'
          : totalLoveMessages >= 10
            ? 'АМБАССАДОРЫ ТЕПЛА'
            : resolvedRelationshipMode === 'work'
              ? 'ЛЕГЕНДЫ ДЕДЛАЙНОВ'
              : bestStreak >= 30
                ? 'МАРАФОНЦЫ СВЯЗИ'
                : 'ГЕНЕРАТОРЫ МЕМОВ';

  const archetypeSecondLine =
    totalCircles >= 5
      ? `${formatNumberRu(totalCircles)} кружочков за год`
      : totalVoices >= 5
        ? `${formatNumberRu(totalVoices)} голосовых за год`
        : `${formatNumberRu(bestStreak)} дней серия подряд`;

  const archetypeTitle = {
    tag: `ваше звание • ${targetYear}`,
    title: archetypeLabel,
    lines: [
      `${formatNumberRu(filtered.length)} сообщений за год`,
      archetypeSecondLine,
      `${String(peakHourObj.hour).padStart(2, '0')}:00 пик активности`,
    ],
  };

  return {
    config,
    resolvedRelationshipMode,
    periodStartLabel: formatDateKeyRu(actualStartKey),
    periodEndLabel: formatDateKeyRu(actualEndKey),
    isPartialYear,
    totalDaysInPeriod,
    activeDaysCount: activeDaysSet.size,
    heatmapYear: targetYear,
    heatmapValues,

    totalMessages: filtered.length,
    totalWords,
    totalChars,
    totalMediaCount,
    totalVoiceAndCirclesSeconds,
    totalCallsCount,
    totalCallsSeconds,

    personA: statsA,
    personB: statsB,

    monthlyCounts,
    peakMonth,

    hourlyCounts: hourlyArr,
    peakHour: peakHourObj.hour,
    peakHourCount: peakHourObj.total,
    timeArchetype,
    weekdayVsWeekend: {
      weekdayAvg: Math.round(weekdayTotal / 5),
      weekendAvg: Math.round(weekendTotal / 2),
      busiestWeekdayLabel: WEEKDAYS_RU[busiestWdIdx],
    },

    peakDay,
    longestStreak: {
      days: bestStreak,
      startDateLabel: formatDateKeyShortRu(bestStart),
      endDateLabel: formatDateKeyShortRu(bestEnd),
    },
    longestMessage: longestMsg,

    nightTalks: {
      totalNightMessages: nightTotal,
      sharePercent: Math.round(nightShare * 10) / 10,
      latestMessageTime: latestNightMsg?.timeLabel || '02:14',
      latestMessageDate: latestNightMsg ? formatDateKeyShortRu(latestNightMsg.dateKey) : '',
      latestQuote: latestNightMsg
        ? {
            messageId: latestNightMsg.id,
            authorId: latestNightMsg.authorId,
            authorName:
              latestNightMsg.authorId === config.personAId ? statsA.shortName : statsB.shortName,
            text: latestNightMsg.text.trim().slice(0, 140),
            dateLabel: formatDateKeyShortRu(latestNightMsg.dateKey),
            timeLabel: latestNightMsg.timeLabel,
          }
        : undefined,
      nightInitiatorName,
    },

    topEmojis: sortMap(globalEmojis, 10).map(([emoji, count]) => ({ emoji, count })),
    topStickerEmojis: sortMap(globalStickerEmojis, 6).map(([emoji, count]) => ({ emoji, count })),
    topReactions: sortMap(globalReactions, 6).map(([emoji, count]) => ({ emoji, count })),

    totalLaughterMessages,
    laughterSharePercent: Math.round((totalLaughterMessages / totalMessages) * 1000) / 10,
    topLaughStyle,

    totalLoveMessages,
    hasStrongLoveSignals: totalLoveMessages >= 3,

    ...semantic,
    archetypeTitle,

    methodologyNotes: {
      initiator: 'Началом нового диалога считается сообщение после паузы ≥ 4 часов.',
      replySpeed:
        'Медианное время ответа другому участнику внутри активного диалога (пауза < 4 часов). Медиана защищает от ночных перерывов.',
      words:
        'Считаются все буквенно-цифровые слова в сообщениях, исключая URL-ссылки; для топа слов отфильтрованы предлоги и стоп-слова.',
      laughter:
        'Учитываются паттерны смеха («ахаха», «хпхп», «ору», «ржу», «лол», «кек»), эмодзи 😂🤣💀 и смешные реакции.',
      love: 'Признания в любви считаются по прямым фразам («люблю тебя», «я тебя люблю», «обожаю тебя», «love you», одиночное «люблю ❤️»), исключая отрицания («не люблю») и бытовые упоминания вроде «люблю пиццу».',
      night: 'Ночными считаются сообщения, отправленные с 00:00 до 05:59 в выбранном часовом поясе.',
    },
  };
}
