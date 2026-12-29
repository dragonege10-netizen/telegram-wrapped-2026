import type {
  AnalysisConfig,
  LiveMediaBundle,
  NormalizedMessage,
  ParsedChatResult,
} from '../types/wrapped';
import { formatDateKeyShortRu, getFirstWordName, getSafePersonName } from '../utils/formatters';
import { isLaughterMessage, isLoveOrWarmMessage } from '../utils/russianNlp';

function blobToCompactImageDataUrl(blob: Blob, maxDim = 440): Promise<string> {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objUrl);
          reject(new Error('No 2D canvas'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const isWebp = blob.type.includes('webp');
        const out = isWebp
          ? canvas.toDataURL('image/webp', 0.82)
          : canvas.toDataURL('image/jpeg', 0.78);
        URL.revokeObjectURL(objUrl);
        resolve(out);
      } catch (err) {
        URL.revokeObjectURL(objUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error('Failed to load image'));
    };
    img.src = objUrl;
  });
}

interface ScoredCandidate {
  msg: NormalizedMessage;
  score: number;
  reason: string;
  contextCaption?: string;
}

/**
 * Inspects nearby messages (within 3 minutes) to find reactions, captions, laughter,
 * or replies that explain WHY a photo or video circle is memorable instead of random.
 */
function scoreMediaCandidate(
  inRange: NormalizedMessage[],
  idx: number,
  peakDayKey?: string,
  kind: 'photo' | 'circle' = 'photo'
): ScoredCandidate {
  const m = inRange[idx];
  let score = 0;
  const reasons: string[] = [];

  if (m.reactions.length > 0) {
    score += 8 + Math.min(6, m.reactions.length * 2);
    const emojis = m.reactions
      .map((r) => r.emoji)
      .filter(Boolean)
      .slice(0, 3)
      .join(' ');
    reasons.push(emojis ? `Реакции ${emojis}` : 'Есть реакции');
  }

  const trimmed = m.text.trim();
  let contextCaption = trimmed.length >= 2 ? trimmed.slice(0, 88) : undefined;
  if (trimmed.length >= 6) {
    score += 6;
    reasons.push('С подписью');
  }

  // Look at next/prev 2 messages within 3 minutes for laughter, love, or direct reply
  for (let offset = -1; offset <= 2; offset++) {
    if (offset === 0) continue;
    const neighbor = inRange[idx + offset];
    if (!neighbor) continue;
    const gapMs = Math.abs(neighbor.timestampMs - m.timestampMs);
    if (gapMs > 180_000) continue;

    const isDirectReply = neighbor.replyToId === m.id;
    const nText = neighbor.text.trim();
    if (isDirectReply) score += 5;

    if (isLaughterMessage(nText, neighbor.reactions).isLaugh) {
      score += 5;
      if (!reasons.includes('Вызвало смех 😂')) reasons.push('Вызвало смех 😂');
      if (!contextCaption && nText.length >= 3) {
        contextCaption = nText.slice(0, 82);
      }
    } else if (isLoveOrWarmMessage(nText).isWarm) {
      score += 4;
      if (!reasons.includes('Тёплый отклик ❤️')) reasons.push('Тёплый отклик ❤️');
      if (!contextCaption && nText.length >= 3) {
        contextCaption = nText.slice(0, 82);
      }
    } else if (isDirectReply && !contextCaption && nText.length >= 4) {
      contextCaption = nText.slice(0, 82);
      reasons.push('С ответом');
    }
  }

  if (peakDayKey && m.dateKey === peakDayKey) {
    score += 4;
    reasons.push('День-рекорд 🔥');
  }

  if (kind === 'circle') {
    if (m.durationSeconds >= 6 && m.durationSeconds <= 50) score += 3;
    else if (m.durationSeconds >= 3) score += 1;
  }

  const reason =
    reasons[0] ||
    (kind === 'circle'
      ? `Кружочек ${m.durationSeconds || 0}с`
      : 'Момент из переписки');

  return { msg: m, score, reason, contextCaption };
}

/**
 * Picks diverse candidates balanced across both participants & different months,
 * prioritizing semantically high-scoring moments first.
 */
function pickBalancedScored(
  scored: ScoredCandidate[],
  limit: number,
  personAId: string
): ScoredCandidate[] {
  const sorted = [...scored].sort((a, b) => b.score - a.score);
  const picked: ScoredCandidate[] = [];
  const usedIds = new Set<number>();
  const usedMonths = new Map<string, number>();

  // Pass 1: try alternating A / B among highest-scoring moments on distinct months
  let wantA = true;
  for (let pass = 0; pass < sorted.length && picked.length < limit; pass++) {
    const candidate = sorted.find((c) => {
      if (usedIds.has(c.msg.id)) return false;
      const isA = c.msg.authorId === personAId;
      if (isA !== wantA) return false;
      const monthCount = usedMonths.get(c.msg.dateKey.slice(0, 7)) || 0;
      return c.score >= 6 || monthCount < 2;
    });
    if (candidate) {
      picked.push(candidate);
      usedIds.add(candidate.msg.id);
      const mk = candidate.msg.dateKey.slice(0, 7);
      usedMonths.set(mk, (usedMonths.get(mk) || 0) + 1);
    }
    wantA = !wantA;
  }

  // Pass 2: fill remaining slots by highest score
  for (const c of sorted) {
    if (picked.length >= limit) break;
    if (!usedIds.has(c.msg.id)) {
      picked.push(c);
      usedIds.add(c.msg.id);
    }
  }

  return picked;
}

/**
 * Extracts smart, semantically scored live media highlights (with extra candidates
 * so users can curate, swap, or pick the hero cover photo before viewing Stories).
 */
export async function extractLiveMediaHighlights(
  parsed: ParsedChatResult,
  config: AnalysisConfig,
  peakDayKey?: string
): Promise<LiveMediaBundle | undefined> {
  if (!parsed.hasMediaFiles || !parsed.resolveMediaBlob) return undefined;

  const resolver = parsed.resolveMediaBlob;
  const nameA = getFirstWordName(getSafePersonName(config.personAName, 'A', config.privacyMode));
  const nameB = getFirstWordName(getSafePersonName(config.personBName, 'B', config.privacyMode));
  const authorLabel = (id: string) => (id === config.personAId ? nameA : nameB);

  const inRange = parsed.messages.filter(
    (m) =>
      (m.authorId === config.personAId || m.authorId === config.personBId) &&
      m.dateKey >= config.startDate &&
      m.dateKey <= config.endDate
  );

  // 1. Score all photos & extract up to 12 candidate thumbnails (top 4 selected by default)
  const scoredPhotos: ScoredCandidate[] = [];
  for (let i = 0; i < inRange.length; i++) {
    const m = inRange[i];
    if (m.isPhoto && m.photoPath && !m.hasSpoiler) {
      scoredPhotos.push(scoreMediaCandidate(inRange, i, peakDayKey, 'photo'));
    }
  }

  const candidatePhotos = pickBalancedScored(scoredPhotos, 12, config.personAId);
  const photos: LiveMediaBundle['photos'] = [];
  for (const item of candidatePhotos) {
    const m = item.msg;
    if (!m.photoPath) continue;
    try {
      const blob = await resolver(m.photoPath);
      if (!blob) continue;
      const url = await blobToCompactImageDataUrl(blob, 440);
      const reactionEmojis = m.reactions.map((r) => r.emoji).filter(Boolean).slice(0, 3);
      photos.push({
        id: m.id,
        url,
        authorId: m.authorId,
        authorName: authorLabel(m.authorId),
        dateKey: m.dateKey,
        dateLabel: formatDateKeyShortRu(m.dateKey),
        caption: item.contextCaption,
        reactionEmojis: reactionEmojis.length > 0 ? reactionEmojis : undefined,
        reason: item.reason,
        selected: photos.length < 4,
        isHero: photos.length === 0,
      });
    } catch {
      // Skip unreadable/corrupted image file gracefully
    }
  }

  // 2. Top 4 most frequent stickers (.webp directly or thumbnail for .tgs/.webm)
  const stickerGroups = new Map<string, { path: string; emoji: string; count: number }>();
  for (const m of inRange) {
    if (m.mediaType !== 'sticker') continue;
    const imgPath =
      m.filePath && m.filePath.toLowerCase().endsWith('.webp')
        ? m.filePath
        : m.thumbPath || m.filePath;
    if (!imgPath) continue;
    const key = imgPath.toLowerCase();
    const prev = stickerGroups.get(key);
    if (prev) prev.count += 1;
    else {
      stickerGroups.set(key, {
        path: imgPath,
        emoji: m.stickerEmoji || '🎭',
        count: 1,
      });
    }
  }
  const topStickerDefs = Array.from(stickerGroups.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const stickers: LiveMediaBundle['stickers'] = [];
  for (const s of topStickerDefs) {
    if (s.path.toLowerCase().endsWith('.tgs') || s.path.toLowerCase().endsWith('.webm')) continue;
    try {
      const blob = await resolver(s.path);
      if (!blob) continue;
      const url = await blobToCompactImageDataUrl(blob, 220);
      stickers.push({ url, emoji: s.emoji, count: s.count });
    } catch {
      // Skip
    }
  }

  // 3. Score all video circles & extract up to 8 candidates (top 3 selected by default)
  const scoredCircles: ScoredCandidate[] = [];
  for (let i = 0; i < inRange.length; i++) {
    const m = inRange[i];
    if (m.mediaType === 'video_message' && (m.thumbPath || m.filePath)) {
      scoredCircles.push(scoreMediaCandidate(inRange, i, peakDayKey, 'circle'));
    }
  }

  const candidateCircles = pickBalancedScored(scoredCircles, 8, config.personAId);
  const circles: LiveMediaBundle['circles'] = [];
  for (const item of candidateCircles) {
    const m = item.msg;
    try {
      let thumbUrl = '';
      if (m.thumbPath) {
        const tBlob = await resolver(m.thumbPath);
        if (tBlob) thumbUrl = await blobToCompactImageDataUrl(tBlob, 240);
      }
      let videoUrl: string | undefined;
      if (m.filePath) {
        const vBlob = await resolver(m.filePath);
        if (vBlob) videoUrl = URL.createObjectURL(vBlob);
      }
      if (thumbUrl || videoUrl) {
        const reactionEmojis = m.reactions.map((r) => r.emoji).filter(Boolean).slice(0, 3);
        circles.push({
          id: m.id,
          thumbUrl,
          videoUrl,
          authorId: m.authorId,
          authorName: authorLabel(m.authorId),
          dateKey: m.dateKey,
          dateLabel: formatDateKeyShortRu(m.dateKey),
          durationSeconds: m.durationSeconds,
          reactionEmojis: reactionEmojis.length > 0 ? reactionEmojis : undefined,
          reason: item.reason,
          selected: circles.length < 3,
        });
      }
    } catch {
      // Skip
    }
  }

  // 4. Up to 4 notable voice samples (balanced + longest)
  const scoredVoices: ScoredCandidate[] = [];
  for (let i = 0; i < inRange.length; i++) {
    const m = inRange[i];
    if (m.mediaType === 'voice_message' && m.filePath && m.durationSeconds >= 3) {
      const c = scoreMediaCandidate(inRange, i, peakDayKey, 'circle');
      c.score += Math.min(8, Math.round(m.durationSeconds / 12));
      scoredVoices.push(c);
    }
  }
  const candidateVoices = pickBalancedScored(scoredVoices, 4, config.personAId);
  const voices: LiveMediaBundle['voices'] = [];
  for (const item of candidateVoices) {
    const m = item.msg;
    if (!m.filePath) continue;
    try {
      const aBlob = await resolver(m.filePath);
      if (!aBlob) continue;
      voices.push({
        id: m.id,
        audioUrl: URL.createObjectURL(aBlob),
        authorId: m.authorId,
        authorName: authorLabel(m.authorId),
        dateLabel: formatDateKeyShortRu(m.dateKey),
        durationSeconds: m.durationSeconds,
        reason: item.reason,
        selected: voices.length < 2,
      });
    } catch {
      // Skip
    }
  }

  if (
    photos.length === 0 &&
    stickers.length === 0 &&
    circles.length === 0 &&
    voices.length === 0
  ) {
    return undefined;
  }

  return {
    enabled: true,
    photos,
    stickers,
    circles,
    voices,
  };
}
