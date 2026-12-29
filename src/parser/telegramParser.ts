import { unzipSync, strFromU8 } from 'fflate';
import type {
  NormalizedMessage,
  NormalizedServiceEvent,
  ParticipantCandidate,
  ParsedChatResult,
  RawTelegramExport,
  RawTelegramMessage,
  RawTextEntity,
} from '../types/wrapped';
import { normalizeEmoji } from '../utils/russianNlp';

export interface ParseProgress {
  stage: 'reading' | 'unzipping' | 'parsing' | 'normalizing';
  percent: number;
  detail: string;
}

/** Extract plain text + custom emojis + flags from Telegram Desktop text / text_entities */
function extractMessageTextAndEntities(msg: RawTelegramMessage): {
  text: string;
  customEmojis: string[];
  hasLink: boolean;
  hasSpoiler: boolean;
} {
  const customEmojis: string[] = [];
  let hasLink = false;
  let hasSpoiler = Boolean(msg.media_spoiler);
  let text = '';

  if (typeof msg.text === 'string') {
    text = msg.text;
  } else if (Array.isArray(msg.text)) {
    const parts: string[] = [];
    for (const item of msg.text) {
      if (typeof item === 'string') {
        parts.push(item);
      } else if (item && typeof item === 'object') {
        const entity = item as RawTextEntity;
        const t = typeof entity.text === 'string' ? entity.text : '';
        parts.push(t);
        if (entity.type === 'custom_emoji' && t) {
          customEmojis.push(normalizeEmoji(t));
        }
        if (entity.type === 'link' || entity.type === 'text_link') hasLink = true;
        if (entity.type === 'spoiler') hasSpoiler = true;
      }
    }
    text = parts.join('');
  }

  if (Array.isArray(msg.text_entities)) {
    for (const entity of msg.text_entities) {
      if (entity.type === 'custom_emoji' && entity.text && customEmojis.length === 0) {
        customEmojis.push(normalizeEmoji(entity.text));
      }
      if (entity.type === 'link' || entity.type === 'text_link') hasLink = true;
      if (entity.type === 'spoiler') hasSpoiler = true;
    }
  }

  return { text, customEmojis, hasLink, hasSpoiler };
}

function parseTimestampMs(msg: RawTelegramMessage): number {
  if (msg.date_unixtime !== undefined && msg.date_unixtime !== null) {
    const num = Number(msg.date_unixtime);
    if (!Number.isNaN(num) && num > 0) {
      return num > 1e12 ? num : num * 1000;
    }
  }
  if (msg.date) {
    const parsed = Date.parse(msg.date);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 0;
}

/** Format parts in an IANA timezone cleanly */
export function buildTimezoneExtractor(timezone: string) {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      weekday: 'short',
    });
  } catch {
    formatter = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      weekday: 'short',
    });
  }

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return (timestampMs: number) => {
    const parts = formatter.formatToParts(new Date(timestampMs));
    const map: Record<string, string> = {};
    for (const p of parts) {
      map[p.type] = p.value;
    }
    const year = Number(map.year || '2026');
    const monthNum = Number(map.month || '1');
    const dayNum = Number(map.day || '1');
    let hour = Number(map.hour || '0');
    if (hour === 24) hour = 0;
    const minute = Number(map.minute || '0');
    const dayOfWeek = weekdayMap[map.weekday || 'Mon'] ?? new Date(timestampMs).getDay();

    const mStr = String(monthNum).padStart(2, '0');
    const dStr = String(dayNum).padStart(2, '0');
    const hStr = String(hour).padStart(2, '0');
    const minStr = String(minute).padStart(2, '0');

    return {
      year,
      monthIndex: monthNum - 1,
      dayOfMonth: dayNum,
      dayOfWeek,
      hour,
      minute,
      dateKey: `${year}-${mStr}-${dStr}`,
      monthKey: `${year}-${mStr}`,
      timeLabel: `${hStr}:${minStr}`,
    };
  };
}

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function normalizeMediaKey(rawPath: string): string {
  const clean = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
  // Match standard Telegram export subfolders regardless of root folder name
  const subFolders = [
    'photos/',
    'stickers/',
    'round_video_messages/',
    'voice_messages/',
    'video_files/',
    'files/',
  ];
  const lower = clean.toLowerCase();
  for (const sub of subFolders) {
    const idx = lower.indexOf(sub);
    if (idx !== -1) {
      return lower.slice(idx);
    }
  }
  const parts = lower.split('/');
  return parts.length > 1 ? parts.slice(1).join('/') : lower;
}

function guessMimeFromPath(p: string): string {
  const l = p.toLowerCase();
  if (l.endsWith('.jpg') || l.endsWith('.jpeg')) return 'image/jpeg';
  if (l.endsWith('.png')) return 'image/png';
  if (l.endsWith('.webp')) return 'image/webp';
  if (l.endsWith('.mp4')) return 'video/mp4';
  if (l.endsWith('.ogg') || l.endsWith('.oga')) return 'audio/ogg';
  if (l.endsWith('.webm')) return 'video/webm';
  return 'application/octet-stream';
}

function createZipMediaResolver(
  source: File | Uint8Array
): (relativePath: string) => Promise<Blob | null> {
  let cachedIndexPromise: Promise<Map<string, Uint8Array>> | null = null;
  let cachedBuffer: Uint8Array | null =
    source instanceof Uint8Array ? source : null;

  const ensureIndex = (): Promise<Map<string, Uint8Array>> => {
    if (cachedIndexPromise) return cachedIndexPromise;
    cachedIndexPromise = (async () => {
      const buf =
        cachedBuffer || new Uint8Array(await (source as File).arrayBuffer());
      // Decompress candidate media files in ONE pass (skipping huge videos > 25MB and text files)
      const matched = unzipSync(buf, {
        filter: (f) => {
          if (f.name.startsWith('__MACOSX/')) return false;
          const lower = f.name.toLowerCase();
          if (
            lower.endsWith('/') ||
            lower.endsWith('.json') ||
            lower.endsWith('.html') ||
            lower.endsWith('.css') ||
            lower.endsWith('.js')
          ) {
            return false;
          }
          return (f.originalSize || 0) <= 25 * 1024 * 1024;
        },
      });
      const map = new Map<string, Uint8Array>();
      for (const [name, bytes] of Object.entries(matched)) {
        map.set(normalizeMediaKey(name), bytes);
      }
      cachedBuffer = null; // Allow raw ZIP buffer GC once indexed
      return map;
    })();
    return cachedIndexPromise;
  };

  return async (relativePath: string) => {
    const map = await ensureIndex();
    const bytes = map.get(normalizeMediaKey(relativePath));
    if (!bytes) return null;
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return new Blob([copy.buffer], { type: guessMimeFromPath(relativePath) });
  };
}

export function createLocalMediaResolver(
  files: FileList | File[]
): ((relativePath: string) => Promise<Blob | null>) | undefined {
  const fileArr = Array.from(files);
  const zipFile = fileArr.find((f) => f.name.toLowerCase().endsWith('.zip'));
  if (zipFile) {
    return createZipMediaResolver(zipFile);
  }
  if (fileArr.length > 1) {
    const folderMap = new Map<string, File>();
    for (const f of fileArr) {
      const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      folderMap.set(normalizeMediaKey(rel), f);
    }
    if (folderMap.size > 1) {
      return async (relativePath: string) =>
        folderMap.get(normalizeMediaKey(relativePath)) || null;
    }
  }
  return undefined;
}

export async function parseTelegramFileInput(
  files: FileList | File[],
  timezone: string,
  onProgress?: (p: ParseProgress) => void
): Promise<ParsedChatResult> {
  const fileArr = Array.from(files);
  if (fileArr.length === 0) {
    throw new Error('Файл не выбран. Перетащите result.json, ZIP-архив или папку экспорта.');
  }

  let jsonString = '';
  let sourceKind: 'json' | 'zip' | 'folder' = 'json';
  let hasMediaFiles = false;
  let resolveMediaBlob: ((relativePath: string) => Promise<Blob | null>) | undefined;

  const zipFile = fileArr.find((f) => f.name.toLowerCase().endsWith('.zip'));
  const jsonFile =
    fileArr.find((f) => f.name.toLowerCase() === 'result.json') ||
    fileArr.find((f) => f.name.toLowerCase().endsWith('.json'));

  if (zipFile) {
    sourceKind = 'zip';
    onProgress?.({
      stage: 'reading',
      percent: 12,
      detail: `Читаем архив ${zipFile.name}...`,
    });
    const buffer = new Uint8Array(await zipFile.arrayBuffer());
    onProgress?.({
      stage: 'unzipping',
      percent: 32,
      detail: 'Распаковываем ZIP локально в браузере...',
    });
    await yieldToMain();

    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(buffer, {
        filter: (file) => file.name.toLowerCase().endsWith('.json'),
      });
    } catch {
      throw new Error(
        'Не удалось распаковать ZIP-архив. Возможно, файл повреждён или защищён паролем.'
      );
    }

    const jsonNames = Object.keys(entries).filter((name) => !name.startsWith('__MACOSX/'));
    const targetName =
      jsonNames.find((n) => n.toLowerCase().endsWith('/result.json') || n.toLowerCase() === 'result.json') ||
      jsonNames[0];

    if (!targetName) {
      throw new Error(
        'Внутри ZIP-архива не найден файл result.json. Убедитесь, что экспорт из Telegram Desktop выполнен в формате JSON.'
      );
    }

    jsonString = strFromU8(entries[targetName]);
    hasMediaFiles = true;
    resolveMediaBlob = createZipMediaResolver(buffer);
  } else if (jsonFile) {
    sourceKind = fileArr.length > 1 ? 'folder' : 'json';
    onProgress?.({
      stage: 'reading',
      percent: 22,
      detail: `Читаем ${jsonFile.name} (${(jsonFile.size / 1024 / 1024).toFixed(1)} МБ)...`,
    });
    jsonString = await jsonFile.text();

    if (fileArr.length > 1) {
      const folderMap = new Map<string, File>();
      for (const f of fileArr) {
        const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
        const key = normalizeMediaKey(rel);
        folderMap.set(key, f);
      }
      if (folderMap.size > 1) {
        hasMediaFiles = true;
        resolveMediaBlob = async (relativePath: string) => {
          const key = normalizeMediaKey(relativePath);
          return folderMap.get(key) || null;
        };
      }
    }
  } else {
    throw new Error(
      'Не найден JSON или ZIP файл. Экспортируйте чат в Telegram Desktop в формате Machine-readable JSON.'
    );
  }

  // Strip UTF-8 BOM if present
  if (jsonString.charCodeAt(0) === 0xfeff) {
    jsonString = jsonString.slice(1);
  }

  onProgress?.({
    stage: 'parsing',
    percent: 48,
    detail: 'Разбираем структуру сообщений Telegram...',
  });
  await yieldToMain();

  let raw: RawTelegramExport;
  try {
    raw = JSON.parse(jsonString) as RawTelegramExport;
  } catch {
    throw new Error(
      'Файл JSON повреждён или имеет некорректный синтаксис. Проверьте, что экспорт завершился полностью.'
    );
  }

  if (!raw || !Array.isArray(raw.messages)) {
    throw new Error(
      'В файле отсутствует массив messages. Это не похоже на экспорт переписки Telegram Desktop.'
    );
  }

  const res = await normalizeRawTelegramExport(raw, timezone, sourceKind, onProgress);
  return {
    ...res,
    hasMediaFiles,
    resolveMediaBlob,
  };
}

export async function normalizeRawTelegramExport(
  raw: RawTelegramExport,
  timezone: string,
  sourceKind: 'json' | 'zip' | 'folder' | 'demo',
  onProgress?: (p: ParseProgress) => void
): Promise<ParsedChatResult> {
  const warnings: string[] = [];
  const rawMessages = raw.messages;
  const totalRaw = rawMessages.length;

  if (totalRaw === 0) {
    throw new Error('В этом чате 0 сообщений — анализировать нечего.');
  }

  const extractTz = buildTimezoneExtractor(timezone);
  const messages: NormalizedMessage[] = [];
  const serviceEvents: NormalizedServiceEvent[] = [];
  const authorCounts = new Map<string, { id: string; rawName: string; count: number }>();

  let minTs = Number.POSITIVE_INFINITY;
  let maxTs = 0;

  const CHUNK_SIZE = 2500;
  for (let i = 0; i < totalRaw; i++) {
    const m = rawMessages[i];
    if (!m || typeof m !== 'object') continue;

    const timestampMs = parseTimestampMs(m);
    if (!timestampMs) continue;

    if (timestampMs < minTs) minTs = timestampMs;
    if (timestampMs > maxTs) maxTs = timestampMs;

    const tz = extractTz(timestampMs);

    if (m.type === 'service') {
      serviceEvents.push({
        id: m.id,
        timestampMs,
        dateKey: tz.dateKey,
        action: m.action || 'service',
        actorName: m.actor,
        durationSeconds: typeof m.duration_seconds === 'number' ? m.duration_seconds : undefined,
      });
      continue;
    }

    if (m.type !== 'message') continue;

    const rawName = (m.from || 'Неизвестный участник').trim();
    const authorId = m.from_id || `name:${rawName}`;

    const existingAuthor = authorCounts.get(authorId);
    if (existingAuthor) {
      existingAuthor.count += 1;
      if (rawName && existingAuthor.rawName === 'Неизвестный участник') {
        existingAuthor.rawName = rawName;
      }
    } else {
      authorCounts.set(authorId, { id: authorId, rawName, count: 1 });
    }

    const { text, customEmojis, hasLink, hasSpoiler } = extractMessageTextAndEntities(m);
    const reactions = Array.isArray(m.reactions)
      ? m.reactions
          .filter((r) => r && r.emoji)
          .map((r) => ({
            emoji: normalizeEmoji(r.emoji!),
            count: r.count || 1,
            byIds: Array.isArray(r.recent)
              ? r.recent.map((x) => x.from_id || x.from || '').filter(Boolean)
              : [],
          }))
      : [];

    messages.push({
      id: m.id,
      authorId,
      authorName: rawName,
      timestampMs,
      year: tz.year,
      monthIndex: tz.monthIndex,
      dayOfMonth: tz.dayOfMonth,
      dayOfWeek: tz.dayOfWeek,
      hour: tz.hour,
      minute: tz.minute,
      dateKey: tz.dateKey,
      monthKey: tz.monthKey,
      timeLabel: tz.timeLabel,
      text,
      customEmojis,
      hasLink,
      hasSpoiler,
      replyToId: typeof m.reply_to_message_id === 'number' ? m.reply_to_message_id : undefined,
      forwardedFrom: m.forwarded_from,
      isEdited: Boolean(m.edited || m.edited_unixtime),
      isPhoto: Boolean(m.photo),
      photoPath: typeof m.photo === 'string' ? m.photo : undefined,
      filePath: typeof m.file === 'string' ? m.file : undefined,
      thumbPath: typeof m.thumbnail === 'string' ? m.thumbnail : undefined,
      mediaType: m.media_type,
      stickerEmoji: m.sticker_emoji ? normalizeEmoji(m.sticker_emoji) : undefined,
      durationSeconds: typeof m.duration_seconds === 'number' ? m.duration_seconds : 0,
      reactions,
    });

    if (i > 0 && i % CHUNK_SIZE === 0) {
      const pct = 52 + Math.round((i / totalRaw) * 44);
      onProgress?.({
        stage: 'normalizing',
        percent: pct,
        detail: `Обработано ${i.toLocaleString('ru-RU')} из ${totalRaw.toLocaleString('ru-RU')} сообщений...`,
      });
      await yieldToMain();
    }
  }

  messages.sort((a, b) => a.timestampMs - b.timestampMs);

  const participants: ParticipantCandidate[] = Array.from(authorCounts.values())
    .sort((a, b) => b.count - a.count)
    .map((p) => ({
      id: p.id,
      rawName: p.rawName,
      messageCount: p.count,
    }));

  if (participants.length < 2) {
    warnings.push(
      'Обнаружен только один активный автор в выбранном файле. Для дуэта часть сравнительных экранов будет адаптирована.'
    );
  } else if (participants.length > 2) {
    warnings.push(
      `Обнаружено ${participants.length} участников (возможно, групповой чат или переименование аккаунта). Выберите двух главных героев на следующем шаге.`
    );
  }

  if (raw.type && raw.type !== 'personal_chat') {
    warnings.push(`Тип чата в экспорте: ${raw.type}. Расчёты выполнены для двух выбранных участников.`);
  }

  onProgress?.({
    stage: 'normalizing',
    percent: 100,
    detail: `Готово! Загружено ${messages.length.toLocaleString('ru-RU')} сообщений.`,
  });

  return {
    chatName: raw.name || 'Личная переписка',
    chatType: raw.type || 'personal_chat',
    totalRawMessages: totalRaw,
    participants,
    messages,
    serviceEvents,
    minTimestampMs: Number.isFinite(minTs) ? minTs : Date.now(),
    maxTimestampMs: maxTs || Date.now(),
    sourceKind,
    warnings,
  };
}
