import type {
  CuratedMoment,
  FunFact,
  Nomination,
  NormalizedMessage,
  ParticipantStats,
  QuoteLine,
  StyleContrast,
  TopicStat,
} from '../types/wrapped';
import {
  formatDateKeyShortRu,
  formatDurationRu,
  formatNumberRu,
  getFirstWordName,
  truncateText,
} from '../utils/formatters';
import {
  isLaughterMessage,
  isLoveOrWarmMessage,
  isStopword,
  matchTopics,
  normalizeMemeToken,
  TOPIC_DEFINITIONS,
  tokenizeWords,
} from '../utils/russianNlp';

function toQuoteLine(
  m: NormalizedMessage,
  nameMap: Map<string, string>
): QuoteLine {
  const displayAuthor = nameMap.get(m.authorId) || getFirstWordName(m.authorName);
  const textFallback =
    m.text.trim() ||
    (m.stickerEmoji
      ? `[Стикер ${m.stickerEmoji}]`
      : m.mediaType === 'video_message'
        ? `[Кружочек ${m.durationSeconds}с]`
        : m.mediaType === 'voice_message'
          ? `[Голосовое ${m.durationSeconds}с]`
          : m.isPhoto
            ? '[Фотография]'
            : '[Медиа]');

  return {
    messageId: m.id,
    authorId: m.authorId,
    authorName: displayAuthor,
    text: truncateText(textFallback, 220),
    dateLabel: formatDateKeyShortRu(m.dateKey),
    timeLabel: m.timeLabel,
    isReply: Boolean(m.replyToId),
    reactionEmojis: m.reactions.map((r) => r.emoji),
  };
}

function isCleanReadableMessage(m: NormalizedMessage): boolean {
  const t = m.text.trim();
  if (!t || t.length < 2) return false;
  if (/^https?:\/\/\S+$/i.test(t)) return false;
  if (m.forwardedFrom && t.length > 260) return false; // skip long forwarded news walls
  return true;
}

export interface SemanticAnalysisOutput {
  sharedCatchphrases: Array<{
    phrase: string;
    totalCount: number;
    personACount: number;
    personBCount: number;
    daysUsed: number;
    sampleQuote?: QuoteLine;
  }>;
  phraseOfTheYear: {
    phrase: string;
    count: number;
    daysUsed: number;
    explanation: string;
    sampleQuote?: QuoteLine;
  } | null;
  mainMemeOfTheYear: {
    title: string;
    count: number;
    explanation: string;
    quote?: QuoteLine;
  } | null;
  curatedMoments: CuratedMoment[];
  nominations: Nomination[];
  topics: TopicStat[];
  contrasts: StyleContrast[];
  funFacts: FunFact[];
}

export function runSemanticAndHumorAnalysis(params: {
  messages: NormalizedMessage[];
  personA: ParticipantStats;
  personB: ParticipantStats;
  totalCallsCount: number;
  totalCallsSeconds: number;
  topLaughStyle: string;
  peakHour: number;
  longestStreakDays: number;
  relationshipMode: 'couple' | 'friends' | 'work';
}): SemanticAnalysisOutput {
  const {
    messages,
    personA,
    personB,
    totalCallsCount,
    totalCallsSeconds,
    topLaughStyle,
    peakHour,
    longestStreakDays,
    relationshipMode,
  } = params;

  const nameMap = new Map<string, string>([
    [personA.id, personA.shortName],
    [personB.id, personB.shortName],
  ]);
  const msgById = new Map<number, NormalizedMessage>();
  for (const m of messages) msgById.set(m.id, m);

  // 1. Shared catchphrases / inside jokes using TF-IDF specificity & elongated/variant clustering
  interface PhraseBucket {
    key: string;
    surfaceCounts: Map<string, number>;
    countA: number;
    countB: number;
    days: Set<string>;
    months: Map<string, number>;
    normTokens: [string, string];
    sample?: NormalizedMessage;
  }
  const phraseBuckets = new Map<string, PhraseBucket>();
  const singleSignatureBuckets = new Map<string, Omit<PhraseBucket, 'normTokens'>>();
  const tokenDocFreq = new Map<string, number>();
  let totalCleanTextMsgs = 0;

  for (const m of messages) {
    if (m.forwardedFrom) continue;
    if (!isCleanReadableMessage(m) || m.text.length > 220) continue;
    totalCleanTextMsgs++;
    const words = tokenizeWords(m.text);
    const seenInMsg = new Set<string>();
    const seenDocTokens = new Set<string>();

    for (const rawW of words) {
      const nk = normalizeMemeToken(rawW);
      if (nk && !seenDocTokens.has(nk)) {
        seenDocTokens.add(nk);
        tokenDocFreq.set(nk, (tokenDocFreq.get(nk) || 0) + 1);
      }
    }

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const nw = normalizeMemeToken(w);
      if (!isStopword(w) && w.length >= 4 && nw.length >= 3 && !seenInMsg.has(`1:${nw}`)) {
        seenInMsg.add(`1:${nw}`);
        let b = singleSignatureBuckets.get(nw);
        if (!b) {
          b = {
            key: nw,
            surfaceCounts: new Map(),
            countA: 0,
            countB: 0,
            days: new Set(),
            months: new Map(),
            sample: m,
          };
          singleSignatureBuckets.set(nw, b);
        }
        b.surfaceCounts.set(w, (b.surfaceCounts.get(w) || 0) + 1);
        if (m.authorId === personA.id) b.countA += 1;
        else if (m.authorId === personB.id) b.countB += 1;
        b.days.add(m.dateKey);
        b.months.set(m.monthKey, (b.months.get(m.monthKey) || 0) + 1);
      }

      if (i + 1 < words.length) {
        const w2 = words[i + 1];
        if (isStopword(w) && isStopword(w2)) continue;
        if (w.length < 2 || w2.length < 2) continue;
        const nw2 = normalizeMemeToken(w2);
        if (!nw || !nw2) continue;
        const key = `${nw} ${nw2}`;
        const surface = `${w} ${w2}`;
        if (!seenInMsg.has(`2:${key}`)) {
          seenInMsg.add(`2:${key}`);
          let b = phraseBuckets.get(key);
          if (!b) {
            b = {
              key,
              surfaceCounts: new Map(),
              countA: 0,
              countB: 0,
              days: new Set(),
              months: new Map(),
              normTokens: [nw, nw2],
              sample: m,
            };
            phraseBuckets.set(key, b);
          }
          b.surfaceCounts.set(surface, (b.surfaceCounts.get(surface) || 0) + 1);
          if (m.authorId === personA.id) b.countA += 1;
          else if (m.authorId === personB.id) b.countB += 1;
          b.days.add(m.dateKey);
          b.months.set(m.monthKey, (b.months.get(m.monthKey) || 0) + 1);
          if (
            b.sample &&
            m.text.length < 110 &&
            m.text.length > 15 &&
            b.sample.text.length > 110
          ) {
            b.sample = m;
          }
        }
      }
    }
  }

  const pickBestSurface = (surfaceCounts: Map<string, number>, fallback: string): string => {
    let best = fallback;
    let bestCount = -1;
    for (const [s, cnt] of surfaceCounts.entries()) {
      if (cnt > bestCount) {
        bestCount = cnt;
        best = s;
      }
    }
    return best;
  };

  const scorePhraseBucket = (b: PhraseBucket): number => {
    const total = b.countA + b.countB;
    const balance = 1 + Math.min(b.countA, b.countB) / Math.max(b.countA, b.countB);
    const dfMin = Math.max(
      2,
      Math.min(
        tokenDocFreq.get(b.normTokens[0]) || total,
        tokenDocFreq.get(b.normTokens[1]) || total
      )
    );
    // TF-IDF specificity boost: rarer signature words outrank generic filler bigrams
    const idf = Math.log(1 + Math.max(10, totalCleanTextMsgs) / dfMin);
    const peakMonthHits = Math.max(...Array.from(b.months.values()), 1);
    const burstRatio = 1 + Math.min(0.6, peakMonthHits / Math.max(1, total));
    return total * Math.min(b.days.size, 15) * balance * Math.max(0.8, idf) * burstRatio;
  };

  const rawCatchphrases = Array.from(phraseBuckets.values())
    .filter((b) => {
      const total = b.countA + b.countB;
      return total >= 5 && b.countA >= 2 && b.countB >= 2 && b.days.size >= 3;
    })
    .map((b) => ({
      bucket: b,
      displayPhrase: pickBestSurface(b.surfaceCounts, b.key),
      tfidfScore: scorePhraseBucket(b),
    }))
    .sort((a, b) => b.tfidfScore - a.tfidfScore);

  // Deduplicate overlapping bigrams and duplicate sample message IDs
  const sharedCatchphrases: SemanticAnalysisOutput['sharedCatchphrases'] = [];
  const usedPhraseTokens = new Set<string>();
  const usedPhraseMsgIds = new Set<number>();
  for (const item of rawCatchphrases) {
    if (sharedCatchphrases.length >= 8) break;
    const b = item.bucket;
    const [w1, w2] = b.normTokens;
    if (usedPhraseTokens.has(w1) && usedPhraseTokens.has(w2)) continue;
    if (b.sample && usedPhraseMsgIds.has(b.sample.id) && rawCatchphrases.length > 6) continue;
    usedPhraseTokens.add(w1);
    usedPhraseTokens.add(w2);
    if (b.sample) usedPhraseMsgIds.add(b.sample.id);
    sharedCatchphrases.push({
      phrase: item.displayPhrase,
      totalCount: b.countA + b.countB,
      personACount: b.countA,
      personBCount: b.countB,
      daysUsed: b.days.size,
      sampleQuote: b.sample ? toQuoteLine(b.sample, nameMap) : undefined,
    });
  }

  const topPhrase = sharedCatchphrases[0];
  const phraseOfTheYear = topPhrase
    ? {
        phrase: topPhrase.phrase,
        count: topPhrase.totalCount,
        daysUsed: topPhrase.daysUsed,
        explanation: `Вы оба использовали эту фразу ${formatNumberRu(topPhrase.totalCount)} раз в ${topPhrase.daysUsed} разных днях — идеальный маркер вашего общего вайба.`,
        sampleQuote: topPhrase.sampleQuote,
      }
    : null;

  const moments: CuratedMoment[] = [];
  const usedMsgIds = new Set<number>();

  // 2. Funny Typos & Keyboard Mash / Self-Corrections ("*слово") first so they stay distinct
  const typoCandidates: Array<{ pair: NormalizedMessage[]; score: number; note: string }> = [];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (m.forwardedFrom || !isCleanReadableMessage(m)) continue;
    const t = m.text.trim();

    // Pattern A: Immediate correction starting with "*" within 90 seconds
    if (i > 0 && t.startsWith('*') && t.length > 2 && t.length < 45) {
      const prev = messages[i - 1];
      if (
        prev.authorId === m.authorId &&
        m.timestampMs - prev.timestampMs < 90_000 &&
        isCleanReadableMessage(prev) &&
        prev.text.length < 120
      ) {
        const nextLaugh =
          i + 1 < messages.length && isLaughterMessage(messages[i + 1].text).isLaugh;
        typoCandidates.push({
          pair: nextLaugh ? [prev, m, messages[i + 1]] : [prev, m],
          score: nextLaugh ? 42 : 26,
          note: 'Исправление со звёздочкой * в спешке',
        });
      }
    }

    // Pattern B: Funny stretched keyboard mash / caps scream (e.g., ААААА, ЫЫЫ, БЛЛЛ)
    if (
      /(.)\1{4,}/i.test(t) &&
      t.length >= 6 &&
      t.length <= 80 &&
      !/(аха|хах|хпх)/i.test(t)
    ) {
      const nextMsg = i + 1 < messages.length ? messages[i + 1] : null;
      const followedByReactionOrReply =
        (nextMsg &&
          nextMsg.authorId !== m.authorId &&
          nextMsg.timestampMs - m.timestampMs < 120_000) ||
        m.reactions.length > 0;
      if (followedByReactionOrReply) {
        typoCandidates.push({
          pair: nextMsg ? [m, nextMsg] : [m],
          score: 30 + m.reactions.length * 6,
          note: 'Эмоциональный всплеск без тормозов',
        });
      }
    }
  }

  typoCandidates.sort((a, b) => b.score - a.score);
  let typoAdded = 0;
  for (const tc of typoCandidates) {
    if (typoAdded >= 4) break;
    if (tc.pair.some((x) => usedMsgIds.has(x.id))) continue;
    tc.pair.forEach((x) => usedMsgIds.add(x.id));
    typoAdded++;
    moments.push({
      id: `typo-${tc.pair[0].id}`,
      category: 'typo',
      title: `Опечатка / всплеск #${typoAdded}`,
      subtitle: tc.note,
      dateLabel: formatDateKeyShortRu(tc.pair[0].dateKey),
      lines: tc.pair.map((x) => toQuoteLine(x, nameMap)),
      contextNote: `${tc.pair[0].timeLabel} · Можно отредактировать или скрыть перед показом`,
      score: tc.score,
      approved: true,
    });
  }

  // 3. Mine Funny Dialogues via replyToId thread reconstruction + laughter bursts
  interface CandidateThread {
    msgs: NormalizedMessage[];
    score: number;
    reason: string;
    hasReplyChain: boolean;
  }

  const collectReplyAncestors = (leaf: NormalizedMessage, maxHops = 3): NormalizedMessage[] => {
    const chain: NormalizedMessage[] = [leaf];
    const seenIds = new Set<number>([leaf.id]);
    let cursor: NormalizedMessage | undefined = leaf;
    for (let hop = 0; hop < maxHops && cursor?.replyToId; hop++) {
      const parent = msgById.get(cursor.replyToId);
      if (!parent || seenIds.has(parent.id) || !isCleanReadableMessage(parent)) break;
      seenIds.add(parent.id);
      chain.unshift(parent);
      cursor = parent;
    }
    return chain;
  };

  const dialogueCandidates: CandidateThread[] = [];

  for (let i = 1; i < messages.length; i++) {
    const m = messages[i];
    if (m.forwardedFrom) continue;
    const laugh = isLaughterMessage(m.text, m.reactions);
    if (!laugh.isLaugh) continue;

    // Combine explicit reply chain ancestors (if present) with short recent window context
    const prevClean = isCleanReadableMessage(messages[i - 1]) ? messages[i - 1] : null;
    const replySeed = m.replyToId ? m : prevClean?.replyToId ? prevClean : null;
    const replyChain = replySeed ? collectReplyAncestors(replySeed, 3) : [];
    const hasReplyChain = replyChain.length >= 2;

    let windowMsgs: NormalizedMessage[];
    if (hasReplyChain) {
      const merged = [...replyChain];
      if (!merged.some((x) => x.id === m.id) && isCleanReadableMessage(m)) {
        merged.push(m);
      }
      windowMsgs = merged;
    } else {
      let start = i;
      while (
        start > 0 &&
        i - start < 4 &&
        m.timestampMs - messages[start - 1].timestampMs <= 5 * 60 * 1000
      ) {
        start--;
      }
      windowMsgs = messages.slice(start, i + 1).filter(isCleanReadableMessage);
    }

    const authors = new Set(windowMsgs.map((x) => x.authorId));
    if (authors.size < 2 || windowMsgs.length < 2) continue;

    let score = 0;
    const reasons: string[] = [];
    const laughTextLen = m.text.length;
    if (/(ахах|хпхп|пхах|ору|ржу)/i.test(m.text)) {
      score += 18;
      reasons.push('всплеск смеха');
    }
    if (laughTextLen >= 6 && laughTextLen <= 40) score += 10;
    if (m.reactions.length > 0 || windowMsgs.some((x) => x.reactions.length > 0)) {
      score += 12;
      reasons.push('реакции');
    }
    if (hasReplyChain || windowMsgs.some((x) => x.replyToId)) {
      score += 14;
      reasons.push('цепочка «Ответить»');
    }
    if (windowMsgs.some((x) => x.text.includes('?'))) score += 7;
    if (windowMsgs.some((x) => /[А-ЯA-Z]{4,}/.test(x.text))) score += 8;
    const setupText = windowMsgs
      .slice(0, -1)
      .map((x) => x.text)
      .join(' ');
    if (setupText.length >= 16 && setupText.length <= 240) score += 14;
    if (windowMsgs.some((x) => x.hour >= 22 || x.hour <= 4)) score += 6;

    dialogueCandidates.push({
      msgs: windowMsgs.slice(-4),
      score,
      hasReplyChain,
      reason:
        reasons.length > 0
          ? `Найдено по: ${reasons.slice(0, 2).join(' + ')}`
          : 'Найдено по реакции смеха в диалоге',
    });
  }

  dialogueCandidates.sort((a, b) => b.score - a.score);
  let dialogueAdded = 0;
  for (const cand of dialogueCandidates) {
    if (dialogueAdded >= 6) break;
    const slice = cand.msgs;
    if (slice.length < 2) continue;
    // Skip candidates overlapping >50% with already picked scenes
    const overlapCount = slice.filter((x) => usedMsgIds.has(x.id)).length;
    if (overlapCount > 0) continue;

    // Avoid clustering from the exact same day
    const sameDayCount = moments.filter(
      (x) => x.category === 'dialogue' && x.dateLabel === formatDateKeyShortRu(slice[0].dateKey)
    ).length;
    if (sameDayCount >= 1 && dialogueCandidates.length > 10) continue;

    slice.forEach((x) => usedMsgIds.add(x.id));
    dialogueAdded++;
    moments.push({
      id: `dialogue-${slice[0].id}`,
      category: 'dialogue',
      title: `Смешной диалог #${dialogueAdded}`,
      subtitle: cand.hasReplyChain ? 'Точная связка «сетап → панчлайн»' : 'Взрыв смеха в моменте',
      dateLabel: formatDateKeyShortRu(slice[0].dateKey),
      lines: slice.map((x) => toQuoteLine(x, nameMap)),
      contextNote: `${slice[0].timeLabel} · ${cand.reason}`,
      score: cand.score,
      approved: true,
    });
  }

  // 4. Unexpected Replies (replyToId -> humorous or sharp reply)
  const replyCandidates: Array<{ pair: NormalizedMessage[]; score: number }> = [];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (!m.replyToId || m.forwardedFrom || !isCleanReadableMessage(m)) continue;
    const target = msgById.get(m.replyToId);
    if (!target || target.authorId === m.authorId || !isCleanReadableMessage(target)) continue;
    if (target.text.length > 140 || m.text.length > 140) continue;

    const next = i + 1 < messages.length ? messages[i + 1] : null;
    const hasLaughReaction = m.reactions.some((r) => ['😂', '🤣', '💀', '🔥', '❤', '❤️'].includes(r.emoji));
    const nextIsLaugh =
      next &&
      next.authorId !== m.authorId &&
      next.timestampMs - m.timestampMs < 180_000 &&
      isLaughterMessage(next.text).isLaugh;

    if (hasLaughReaction || nextIsLaugh) {
      const score = (hasLaughReaction ? 22 : 0) + (nextIsLaugh ? 20 : 0) + (m.text.length < 70 ? 8 : 0);
      replyCandidates.push({
        pair: nextIsLaugh && next ? [target, m, next] : [target, m],
        score,
      });
    }
  }

  replyCandidates.sort((a, b) => b.score - a.score);
  let unexpectedAdded = 0;
  for (const rc of replyCandidates) {
    if (unexpectedAdded >= 3) break;
    if (rc.pair.some((x) => usedMsgIds.has(x.id))) continue;
    rc.pair.forEach((x) => usedMsgIds.add(x.id));
    unexpectedAdded++;
    moments.push({
      id: `unexpected-${rc.pair[1].id}`,
      category: 'unexpected',
      title: `Неожиданный ответ #${unexpectedAdded}`,
      subtitle: 'Панчлайн через «Ответить»',
      dateLabel: formatDateKeyShortRu(rc.pair[1].dateKey),
      lines: rc.pair.map((x) => toQuoteLine(x, nameMap)),
      contextNote: `${rc.pair[1].timeLabel} · Ответ на сообщение`,
      score: rc.score,
      approved: true,
    });
  }

  // 5. Warmest / Cutest Moments
  const warmCandidates: Array<{ pair: NormalizedMessage[]; score: number }> = [];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (m.forwardedFrom || !isCleanReadableMessage(m) || m.text.length < 14 || m.text.length > 220) {
      continue;
    }
    const warm = isLoveOrWarmMessage(m.text);
    const heartReactions = m.reactions.filter((r) =>
      ['❤️', '🩷', '🥰', '🫂', '🔥', '👍'].includes(r.emoji)
    ).length;

    if (!warm.isWarm && heartReactions === 0) continue;

    let score = 0;
    if (warm.isExplicitLove) score += 28;
    else if (warm.isWarm) score += 18;
    score += heartReactions * 10;
    if (m.text.length >= 25 && m.text.length <= 160) score += 8;

    const next = i + 1 < messages.length ? messages[i + 1] : null;
    const hasWarmReply =
      next &&
      next.authorId !== m.authorId &&
      next.timestampMs - m.timestampMs < 300_000 &&
      isCleanReadableMessage(next) &&
      (isLoveOrWarmMessage(next.text).isWarm || next.text.length < 90);

    warmCandidates.push({
      pair: hasWarmReply && next ? [m, next] : [m],
      score: score + (hasWarmReply ? 10 : 0),
    });
  }

  warmCandidates.sort((a, b) => b.score - a.score);
  let warmAdded = 0;
  for (const wc of warmCandidates) {
    if (warmAdded >= 4) break;
    if (wc.pair.some((x) => usedMsgIds.has(x.id))) continue;
    wc.pair.forEach((x) => usedMsgIds.add(x.id));
    warmAdded++;
    moments.push({
      id: `warm-${wc.pair[0].id}`,
      category: 'warm',
      title: `Тёплый момент #${warmAdded}`,
      subtitle: 'Искренность без фильтров',
      dateLabel: formatDateKeyShortRu(wc.pair[0].dateKey),
      lines: wc.pair.map((x) => toQuoteLine(x, nameMap)),
      contextNote: `${wc.pair[0].timeLabel} · Согрело переписку`,
      score: wc.score,
      approved: true,
    });
  }

  // 6. Inside jokes & Main Meme of the Year
  for (let i = 0; i < Math.min(3, sharedCatchphrases.length); i++) {
    const cp = sharedCatchphrases[i];
    if (cp.sampleQuote) {
      moments.push({
        id: `inside-${i}`,
        category: i === 0 ? 'meme' : 'inside_joke',
        title: i === 0 ? 'Главный мем года' : `Внутренняя шутка #${i}`,
        subtitle: `Повторено ${cp.totalCount} раз в ${cp.daysUsed} днях`,
        dateLabel: cp.sampleQuote.dateLabel,
        lines: [cp.sampleQuote],
        contextNote: `${personA.shortName}: ${cp.personACount}× · ${personB.shortName}: ${cp.personBCount}×`,
        score: cp.totalCount * 2,
        approved: true,
      });
    }
  }

  // Forwarded meme channel stats if available
  const fwdCounts = new Map<string, { name: string; count: number; sample?: NormalizedMessage }>();
  for (const m of messages) {
    if (!m.forwardedFrom) continue;
    if (m.forwardedFrom === personA.name || m.forwardedFrom === personB.name) continue;
    const prev = fwdCounts.get(m.forwardedFrom);
    if (prev) prev.count += 1;
    else fwdCounts.set(m.forwardedFrom, { name: m.forwardedFrom, count: 1, sample: m });
  }
  const topFwdSource = Array.from(fwdCounts.values()).sort((a, b) => b.count - a.count)[0];

  const mainMemeOfTheYear = sharedCatchphrases[0]
    ? {
        title: `«${sharedCatchphrases[0].phrase}»`,
        count: sharedCatchphrases[0].totalCount,
        explanation:
          topFwdSource && topFwdSource.count >= 5
            ? `Ваша общая крылатая фраза звучала ${sharedCatchphrases[0].totalCount} раз, а главным поставщиком пересланных постов стал «${topFwdSource.name}» (${topFwdSource.count} репостов).`
            : `Вы оба превратили это выражение в локальный мем — оно появлялось в переписке ${sharedCatchphrases[0].daysUsed} разных дней.`,
        quote: sharedCatchphrases[0].sampleQuote,
      }
    : topFwdSource
      ? {
          title: `Репосты из «${topFwdSource.name}»`,
          count: topFwdSource.count,
          explanation: `Главный внешний источник мемов и новостей, который вы пересылали друг другу в 2026 году.`,
          quote: topFwdSource.sample ? toQuoteLine(topFwdSource.sample, nameMap) : undefined,
        }
      : null;

  // 7. Topics of the Year
  const topicCounts = new Map<string, { count: number; sample?: NormalizedMessage }>();
  for (const m of messages) {
    if (!m.text || m.text.length < 4) continue;
    const matched = matchTopics(m.text);
    for (const tid of matched) {
      const entry = topicCounts.get(tid);
      if (entry) {
        entry.count += 1;
        if (!entry.sample && isCleanReadableMessage(m) && m.text.length > 20 && m.text.length < 130) {
          entry.sample = m;
        }
      } else {
        topicCounts.set(tid, {
          count: 1,
          sample: isCleanReadableMessage(m) && m.text.length < 130 ? m : undefined,
        });
      }
    }
  }

  const totalTopicHits = Array.from(topicCounts.values()).reduce((s, x) => s + x.count, 0) || 1;
  const topics: TopicStat[] = TOPIC_DEFINITIONS.map((def) => {
    const entry = topicCounts.get(def.id);
    const count = entry?.count || 0;
    return {
      id: def.id,
      label: def.label,
      emoji: def.emoji,
      count,
      sharePercent: Math.round((count / totalTopicHits) * 100),
      keywordsFound: def.keywords.slice(0, 4),
      sampleQuote: entry?.sample ? toQuoteLine(entry.sample, nameMap) : undefined,
    };
  })
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // 8. Style Contrasts
  const contrasts: StyleContrast[] = [];

  if (Math.abs(personA.avgWordsPerMsg - personB.avgWordsPerMsg) >= 1.2) {
    const longer = personA.avgWordsPerMsg > personB.avgWordsPerMsg ? personA : personB;
    const shorter = longer.id === personA.id ? personB : personA;
    contrasts.push({
      id: 'length-contrast',
      title: 'Длина одной мысли',
      personALabel: `${personA.shortName}: ~${personA.avgWordsPerMsg.toFixed(1)} сл./сообщ.`,
      personBLabel: `${personB.shortName}: ~${personB.avgWordsPerMsg.toFixed(1)} сл./сообщ.`,
      detail: `${longer.shortName} любит раскладывать всё по полочкам, а ${shorter.shortName} бьёт очередями из коротких реплик.`,
    });
  }

  const totalVoiceCirclesA = personA.voiceCount + personA.videoCircleCount;
  const totalVoiceCirclesB = personB.voiceCount + personB.videoCircleCount;
  if (totalVoiceCirclesA + totalVoiceCirclesB >= 5) {
    const audioLeader = totalVoiceCirclesA >= totalVoiceCirclesB ? personA : personB;
    const textLeader = audioLeader.id === personA.id ? personB : personA;
    contrasts.push({
      id: 'voice-contrast',
      title: 'Голос и кружочки vs Текст',
      personALabel: `${personA.shortName}: ${personA.voiceCount} ГС + ${personA.videoCircleCount} круж.`,
      personBLabel: `${personB.shortName}: ${personB.voiceCount} ГС + ${personB.videoCircleCount} круж.`,
      detail: `${audioLeader.shortName} — душа аудио- и видеоформата, пока ${textLeader.shortName} остаётся верным классическому тексту.`,
    });
  }

  if (personA.questionCount + personB.questionCount >= 20) {
    contrasts.push({
      id: 'question-contrast',
      title: 'Любопытство и вопросы',
      personALabel: `${personA.shortName}: ${formatNumberRu(personA.questionCount)} вопросов`,
      personBLabel: `${personB.shortName}: ${formatNumberRu(personB.questionCount)} вопросов`,
      detail:
        personA.questionCount > personB.questionCount
          ? `${personA.shortName} задаёт темп разговора вопросами почти в ${(personA.questionCount / Math.max(1, personB.questionCount)).toFixed(1)}× чаще.`
          : `${personB.shortName} задаёт темп разговора вопросами почти в ${(personB.questionCount / Math.max(1, personA.questionCount)).toFixed(1)}× чаще.`,
    });
  }

  if (personA.medianReplySeconds !== null && personB.medianReplySeconds !== null) {
    const faster =
      personA.medianReplySeconds <= personB.medianReplySeconds ? personA : personB;
    contrasts.push({
      id: 'speed-contrast',
      title: 'Скорость реакции',
      personALabel: `${personA.shortName}: медиана ${formatDurationRu(personA.medianReplySeconds)}`,
      personBLabel: `${personB.shortName}: медиана ${formatDurationRu(personB.medianReplySeconds)}`,
      detail: `${faster.shortName} держит телефон ближе к сердцу и отвечает быстрее по ходу дня.`,
    });
  }

  // 9. Bespoke Humorous Nominations
  const nominations: Nomination[] = [];

  // Voice / Video Circles Minister
  if (personA.voiceCount + personB.voiceCount >= 5) {
    const voiceWinner = personA.voiceCount >= personB.voiceCount ? personA : personB;
    const pct = Math.round(
      (voiceWinner.voiceCount / Math.max(1, personA.voiceCount + personB.voiceCount)) * 100
    );
    nominations.push({
      id: 'nom-voice',
      title: 'Министр голосовых сообщений',
      winnerId: voiceWinner.id,
      winnerName: voiceWinner.shortName,
      badgeEmoji: '🎙️',
      reason: `Записал(а) ${pct}% всех голосовых в чате — настоящий подкаст для двоих.`,
      evidenceStat: `${voiceWinner.voiceCount} ГС · ${formatDurationRu(voiceWinner.voiceSeconds)}`,
      approved: true,
    });
  }

  if (personA.videoCircleCount + personB.videoCircleCount >= 5) {
    const circleWinner =
      personA.videoCircleCount >= personB.videoCircleCount ? personA : personB;
    nominations.push({
      id: 'nom-circles',
      title: 'Режиссёр кружочков',
      winnerId: circleWinner.id,
      winnerName: circleWinner.shortName,
      badgeEmoji: '🎥',
      reason: 'Круглый экран Telegram стал личным кинотеатром в 2026 году.',
      evidenceStat: `${circleWinner.videoCircleCount} круж. · ${formatDurationRu(circleWinner.videoCircleSeconds)}`,
      approved: true,
    });
  }

  // Laughter Champion
  const laughWinner = personA.laughterCount >= personB.laughterCount ? personA : personB;
  nominations.push({
    id: 'nom-laugh',
    title: `Чемпион по «${topLaughStyle}»`,
    winnerId: laughWinner.id,
    winnerName: laughWinner.shortName,
    badgeEmoji: '😂',
    reason: 'Главный поставщик смеха и поддерживающего хохота в чате.',
    evidenceStat: `${formatNumberRu(laughWinner.laughterCount)} смешных реакций/сообщений`,
    approved: true,
  });

  // Night Owl
  const nightWinner = personA.nightMessages >= personB.nightMessages ? personA : personB;
  if (nightWinner.nightMessages >= 10) {
    nominations.push({
      id: 'nom-night',
      title: 'Хранитель ночных разговоров',
      winnerId: nightWinner.id,
      winnerName: nightWinner.shortName,
      badgeEmoji: '🦉',
      reason: 'Не спит, когда город уже выключил свет, и продолжает писать после полуночи.',
      evidenceStat: `${formatNumberRu(nightWinner.nightMessages)} сообщений с 00:00 до 06:00`,
      approved: true,
    });
  }

  // Detective of Questions
  const qWinner = personA.questionCount >= personB.questionCount ? personA : personB;
  nominations.push({
    id: 'nom-questions',
    title: 'Мастер неожиданных вопросов',
    winnerId: qWinner.id,
    winnerName: qWinner.shortName,
    badgeEmoji: '🕵️',
    reason: 'Умеет раскрутить любой сюжет одним вопросительным знаком.',
    evidenceStat: `${formatNumberRu(qWinner.questionCount)} вопросов за период`,
    approved: true,
  });

  // Typo / Edit Master
  const editWinner = personA.editedCount >= personB.editedCount ? personA : personB;
  if (editWinner.editedCount >= 10) {
    nominations.push({
      id: 'nom-edits',
      title: 'Перфекционист кнопки «Изменить»',
      winnerId: editWinner.id,
      winnerName: editWinner.shortName,
      badgeEmoji: '✏️',
      reason: 'Сначала отправляет, потом читает и аккуратно правит опечатки.',
      evidenceStat: `${formatNumberRu(editWinner.editedCount)} отредактированных сообщений`,
      approved: true,
    });
  }

  // Burst / Ladder Master ("лесенка")
  if (personA.burstCount + personB.burstCount >= 6) {
    const burstWinner = personA.burstCount >= personB.burstCount ? personA : personB;
    nominations.push({
      id: 'nom-burst',
      title: 'Король лесенок и очередей',
      winnerId: burstWinner.id,
      winnerName: burstWinner.shortName,
      badgeEmoji: '🪜',
      reason:
        relationshipMode === 'friends'
          ? 'Пишет одной мыслью сразу по 4–7 сообщений подряд, чтобы не дать перебить!'
          : 'Делит каждую эмоцию на серию коротких сообщений в реальном времени.',
      evidenceStat: `${formatNumberRu(burstWinner.burstCount)} очередей (рекорд ${burstWinner.maxBurstLength} подряд)`,
      approved: true,
    });
  }

  // Meme / Forward Director
  const fwdWinner = personA.forwardedCount >= personB.forwardedCount ? personA : personB;
  if (fwdWinner.forwardedCount >= 10) {
    nominations.push({
      id: 'nom-memes',
      title: 'Генеральный директор мемов',
      winnerId: fwdWinner.id,
      winnerName: fwdWinner.shortName,
      badgeEmoji: '📦',
      reason: 'Не даёт ленте заскучать и приносит самое свежее со всего Telegram.',
      evidenceStat: `${formatNumberRu(fwdWinner.forwardedCount)} пересланных сообщений`,
      approved: true,
    });
  }

  // Emoji Ambassador
  const topEmojiA = personA.topEmojis[0];
  const topEmojiB = personB.topEmojis[0];
  if (topEmojiA || topEmojiB) {
    const ambassador =
      (topEmojiA?.count || 0) >= (topEmojiB?.count || 0) ? personA : personB;
    const favEmoji = ambassador.topEmojis[0];
    if (favEmoji) {
      nominations.push({
        id: 'nom-emoji',
        title: `Амбассадор эмодзи ${favEmoji.emoji}`,
        winnerId: ambassador.id,
        winnerName: ambassador.shortName,
        badgeEmoji: favEmoji.emoji,
        reason: 'Этим символом можно перевести половину эмоционального спектра участника.',
        evidenceStat: `Использован ${formatNumberRu(favEmoji.count)} раз`,
        approved: true,
      });
    }
  }

  // 10. Fun Facts
  const funFacts: FunFact[] = [];
  const bookPages = Math.max(1, Math.round((personA.wordCount + personB.wordCount) / 280));
  funFacts.push({
    id: 'fact-book',
    emoji: '📖',
    headline: `~${formatNumberRu(bookPages)} страниц романа`,
    detail: `Если распечатать все ваши ${formatNumberRu(personA.wordCount + personB.wordCount)} слов за период, получится толстая книга в твёрдом переплёте.`,
  });

  if (personA.editedCount + personB.editedCount > 0) {
    funFacts.push({
      id: 'fact-edits',
      emoji: '⚡',
      headline: `${formatNumberRu(personA.editedCount + personB.editedCount)} правок на лету`,
      detail: 'Количество сообщений, которые вы отредактировали уже после нажатия «Отправить».',
    });
  }

  if (totalCallsCount > 0) {
    funFacts.push({
      id: 'fact-calls',
      emoji: '📞',
      headline: `${totalCallsCount} созвонов · ${formatDurationRu(totalCallsSeconds)}`,
      detail: 'Помимо переписки, вы успели созвониться прямо в Telegram.',
    });
  }

  funFacts.push({
    id: 'fact-streak-hour',
    emoji: '🔥',
    headline: `Пик в ${String(peakHour).padStart(2, '0')}:00 и серия ${longestStreakDays} дн.`,
    detail: 'Самый заряженный час суток и максимальный марафон общения без единого дня паузы.',
  });

  return {
    sharedCatchphrases,
    phraseOfTheYear,
    mainMemeOfTheYear,
    curatedMoments: moments,
    nominations: nominations.slice(0, 8),
    topics,
    contrasts: contrasts.slice(0, 4),
    funFacts: funFacts.slice(0, 4),
  };
}
