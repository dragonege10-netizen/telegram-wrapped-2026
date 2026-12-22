import type {
  AnalysisConfig,
  LiveMediaBundle,
  NormalizedMessage,
  ParsedChatResult,
} from '../types/wrapped';
import { formatDateKeyShortRu, getFirstWordName, getSafePersonName } from '../utils/formatters';

function blobToCompactImageDataUrl(blob: Blob, maxDim = 420): Promise<string> {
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
        // Preserve transparency for WebP stickers when supported, else JPEG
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

/**
 * Extracts compact, privacy-aware live media highlights (photos, sticker thumbnails,
 * circular video thumbnails + playable clips, and voice samples) from a loaded folder or ZIP.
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

  // 1. Select up to 6 featured photos (prioritize peak day & reacted photos, then evenly spaced)
  const photoMsgs = inRange.filter((m) => m.isPhoto && m.photoPath && !m.hasSpoiler);
  const pickedPhotos: NormalizedMessage[] = [];
  const usedPhotoIds = new Set<number>();

  // Peak day photos first (max 2)
  if (peakDayKey) {
    for (const m of photoMsgs) {
      if (pickedPhotos.length >= 2) break;
      if (m.dateKey === peakDayKey) {
        pickedPhotos.push(m);
        usedPhotoIds.add(m.id);
      }
    }
  }
  // Reacted photos next (max 2)
  for (const m of photoMsgs) {
    if (pickedPhotos.length >= 4) break;
    if (!usedPhotoIds.has(m.id) && m.reactions.length > 0) {
      pickedPhotos.push(m);
      usedPhotoIds.add(m.id);
    }
  }
  // Spread across the year up to 6
  if (pickedPhotos.length < 6 && photoMsgs.length > 0) {
    const step = Math.max(1, Math.floor(photoMsgs.length / (6 - pickedPhotos.length + 1)));
    for (let i = 0; i < photoMsgs.length && pickedPhotos.length < 6; i += step) {
      const m = photoMsgs[i];
      if (!usedPhotoIds.has(m.id)) {
        pickedPhotos.push(m);
        usedPhotoIds.add(m.id);
      }
    }
  }

  const photos: LiveMediaBundle['photos'] = [];
  for (const m of pickedPhotos) {
    if (!m.photoPath) continue;
    try {
      const blob = await resolver(m.photoPath);
      if (!blob) continue;
      const url = await blobToCompactImageDataUrl(blob, 440);
      photos.push({
        id: m.id,
        url,
        authorId: m.authorId,
        authorName: authorLabel(m.authorId),
        dateLabel: formatDateKeyShortRu(m.dateKey),
        caption: m.text.trim() ? m.text.trim().slice(0, 90) : undefined,
      });
    } catch {
      // Skip unreadable/corrupted image file gracefully
    }
  }

  // 2. Top 4 most frequent stickers (use .webp directly or thumbnail for .tgs/.webm)
  const stickerGroups = new Map<
    string,
    { path: string; emoji: string; count: number }
  >();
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

  // 3. Up to 3 video circles (thumbnail data URL + local playable video Blob URL)
  const circleMsgs = inRange.filter(
    (m) => m.mediaType === 'video_message' && (m.thumbPath || m.filePath)
  );
  const circles: LiveMediaBundle['circles'] = [];
  if (circleMsgs.length > 0) {
    const pickIndices = [
      0,
      Math.floor(circleMsgs.length / 2),
      circleMsgs.length - 1,
    ];
    const seenIdx = new Set<number>();
    for (const idx of pickIndices) {
      if (seenIdx.has(idx) || idx < 0 || idx >= circleMsgs.length) continue;
      seenIdx.add(idx);
      const m = circleMsgs[idx];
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
          circles.push({
            id: m.id,
            thumbUrl,
            videoUrl,
            authorId: m.authorId,
            authorName: authorLabel(m.authorId),
            dateLabel: formatDateKeyShortRu(m.dateKey),
            durationSeconds: m.durationSeconds,
          });
        }
      } catch {
        // Skip
      }
    }
  }

  // 4. Up to 2 voice message samples (longest or notable)
  const voiceMsgs = inRange
    .filter((m) => m.mediaType === 'voice_message' && m.filePath && m.durationSeconds >= 3)
    .sort((a, b) => b.durationSeconds - a.durationSeconds)
    .slice(0, 2);

  const voices: LiveMediaBundle['voices'] = [];
  for (const m of voiceMsgs) {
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
