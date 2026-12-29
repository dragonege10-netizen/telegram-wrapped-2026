import { describe, expect, it } from 'vitest';
import { normalizeRawTelegramExport } from '../../parser/telegramParser';
import { analyzeChat } from '../metricsEngine';
import { buildDemoTelegramExport } from '../../data/demoData';
import { getFirstWordName, getSafePersonName } from '../../utils/formatters';
import { isLoveOrWarmMessage, stemRuWord } from '../../utils/russianNlp';
import {
  decodeWrappedFromShareHash,
  encodeWrappedToShareUrl,
  sanitizeAnalyticsForPrivacy,
} from '../../share/shareWrapped';
import { buildStorySlides } from '../../story/buildStorySlides';

describe('Telegram parser and analytics engine', () => {
  it('parses demo export and calculates all 2026 metrics cleanly', async () => {
    const raw = buildDemoTelegramExport();
    const parsed = await normalizeRawTelegramExport(raw, 'Europe/Moscow', 'demo');

    expect(parsed.participants.length).toBe(2);
    expect(parsed.messages.length).toBeGreaterThan(1400);

    const result = analyzeChat(parsed, {
      personAId: parsed.participants[0].id,
      personBId: parsed.participants[1].id,
      personAName: parsed.participants[0].rawName,
      personBName: parsed.participants[1].rawName,
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      timezone: 'Europe/Moscow',
      privacyMode: 'full',
    });

    expect(result.totalMessages).toBeGreaterThan(1400);
    expect(result.personA.percentage + result.personB.percentage).toBeCloseTo(100, 0);
    expect(result.totalWords).toBeGreaterThan(5000);
    expect(result.peakMonth.monthKey).toBe('2026-10');
    expect(result.longestStreak.days).toBeGreaterThan(3);
    expect(result.totalLaughterMessages).toBeGreaterThan(50);
    expect(result.curatedMoments.length).toBeGreaterThan(4);
    expect(result.curatedMoments.some((m) => m.category === 'typo')).toBe(true);
    expect(result.nominations.length).toBeGreaterThan(3);
    expect(result.topics.length).toBeGreaterThan(2);
    expect(result.totalCallsCount).toBe(2);
    expect(result.phraseOfTheYear).not.toBeNull();
  });

  it('preserves participant numbers in anonymous privacy mode', () => {
    const a = getSafePersonName('Саша', 'A', 'anonymous');
    const b = getSafePersonName('Женя', 'B', 'anonymous');
    expect(getFirstWordName(a)).toBe('Участник 1');
    expect(getFirstWordName(b)).toBe('Участник 2');
  });

  it('encodes and decodes shareable wrapped hash roundtrip cleanly', async () => {
    const raw = buildDemoTelegramExport();
    const parsed = await normalizeRawTelegramExport(raw, 'Asia/Yekaterinburg', 'demo');
    const res = analyzeChat(parsed, {
      personAId: parsed.participants[0].id,
      personBId: parsed.participants[1].id,
      personAName: 'Данил',
      personBName: 'Никита',
      startDate: '2026-01-01',
      endDate: '2026-12-21',
      timezone: 'Asia/Yekaterinburg',
      privacyMode: 'full',
    });

    const url = encodeWrappedToShareUrl(res, 'https://example.com/');
    const hash = url.slice('https://example.com/'.length);
    const decoded = decodeWrappedFromShareHash(hash);

    expect(decoded).not.toBeNull();
    expect(decoded?.personA.shortName).toBe('Данил');
    expect(decoded?.personB.shortName).toBe('Никита');
    expect(decoded?.totalMessages).toBe(res.totalMessages);
    expect(decoded?.heatmapValues.length).toBeGreaterThanOrEqual(365);
    expect(url.length).toBeLessThan(13000);
  });

  it('groups Russian word inflections and detects relationship modes', () => {
    expect(stemRuWord('работа')).toBe(stemRuWord('работу'));
    expect(stemRuWord('красавчик')).toBe('красавчик');
  });

  it('preserves photoPath, filePath, and thumbPath for live media extraction', async () => {
    const parsed = await normalizeRawTelegramExport(
      {
        name: 'Media Test',
        type: 'personal_chat',
        messages: [
          {
            id: 1,
            type: 'message',
            date: '2026-05-01T12:00:00',
            date_unixtime: '1777626000',
            from: 'Данил',
            from_id: 'u1',
            text: '',
            photo: 'photos/photo_1.jpg',
          },
          {
            id: 2,
            type: 'message',
            date: '2026-05-01T12:05:00',
            date_unixtime: '1777626300',
            from: 'Никита',
            from_id: 'u2',
            text: '',
            media_type: 'video_message',
            file: 'round_video_messages/v1.mp4',
            thumbnail: 'round_video_messages/v1.mp4_thumb.jpg',
            duration_seconds: 12,
          },
        ],
      },
      'Europe/Moscow',
      'folder'
    );
    expect(parsed.messages[0].photoPath).toBe('photos/photo_1.jpg');
    expect(parsed.messages[1].filePath).toBe('round_video_messages/v1.mp4');
    expect(parsed.messages[1].thumbPath).toBe('round_video_messages/v1.mp4_thumb.jpg');
  });

  it('respects selected liveMedia photos when building photo-gallery slides', async () => {
    const raw = buildDemoTelegramExport();
    const parsed = await normalizeRawTelegramExport(raw, 'Europe/Moscow', 'demo');
    const res = analyzeChat(parsed, {
      personAId: parsed.participants[0].id,
      personBId: parsed.participants[1].id,
      personAName: 'Данил',
      personBName: 'Никита',
      startDate: '2026-01-01',
      endDate: '2026-12-21',
      timezone: 'Europe/Moscow',
      privacyMode: 'full',
    });

    const mkPhoto = (id: number, selected: boolean) => ({
      id,
      url: 'data:image/jpeg;base64,xx',
      authorId: res.personA.id,
      authorName: 'Данил',
      dateKey: '2026-05-01',
      dateLabel: '1 мая',
      reason: 'Реакции ❤️',
      selected,
    });

    const slidesDeselected = buildStorySlides({
      ...res,
      liveMedia: {
        enabled: true,
        photos: [mkPhoto(1, false), mkPhoto(2, false), mkPhoto(3, true)],
        stickers: [],
        circles: [],
        voices: [],
      },
    });
    expect(slidesDeselected.some((s) => s.kind === 'photo-gallery')).toBe(false);

    const slidesSixSelected = buildStorySlides({
      ...res,
      liveMedia: {
        enabled: true,
        photos: [1, 2, 3, 4, 5, 6].map((id) => mkPhoto(id, true)),
        stickers: [],
        circles: [],
        voices: [],
      },
    });
    expect(slidesSixSelected.filter((s) => s.kind === 'photo-gallery').length).toBe(2);
  });

  it('accurately counts genuine love confessions and skips food/negated phrases', () => {
    expect(isLoveOrWarmMessage('Я тебя люблю ❤️').isExplicitLove).toBe(true);
    expect(isLoveOrWarmMessage('Очень люблю!!').isExplicitLove).toBe(true);
    expect(isLoveOrWarmMessage('I love you so much').isExplicitLove).toBe(true);
    expect(isLoveOrWarmMessage('Обожаю тебя').isExplicitLove).toBe(true);
    expect(isLoveOrWarmMessage('Люблю пиццу и кофе').isExplicitLove).toBe(false);
    expect(isLoveOrWarmMessage('Не люблю понедельники').isExplicitLove).toBe(false);
  });

  it('sanitizes quotes and names in share payload according to privacyMode', async () => {
    const raw = buildDemoTelegramExport();
    const parsed = await normalizeRawTelegramExport(raw, 'Europe/Moscow', 'demo');
    const result = analyzeChat(parsed, {
      personAId: parsed.participants[0].id,
      personBId: parsed.participants[1].id,
      personAName: 'Данил',
      personBName: 'Никита',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      timezone: 'Europe/Moscow',
      privacyMode: 'stats-only',
    });

    const sanitized = sanitizeAnalyticsForPrivacy(result);
    expect(sanitized.curatedMoments.length).toBe(0);
    expect(sanitized.personA.shortName).toBe('Участник 1');
    expect(sanitized.personB.shortName).toBe('Участник 2');
    expect(sanitized.longestMessage?.excerpt).toContain('скрыт');

    const shareUrl = encodeWrappedToShareUrl(result, 'https://example.com/');
    const hash = shareUrl.slice(shareUrl.indexOf('#w='));
    const decoded = decodeWrappedFromShareHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.curatedMoments.length).toBe(0);
    expect(decoded?.personA.name).toBe('Участник 1');
  });

  it('auto-detects work relationship mode and supports short story deck', async () => {
    const workMessages = Array.from({ length: 30 }).map((_, i) => ({
      id: i + 1,
      type: 'message',
      date: `2026-03-${String((i % 20) + 1).padStart(2, '0')}T11:00:00`,
      date_unixtime: String(Math.floor(Date.parse('2026-03-01T11:00:00Z') / 1000) + i * 3600),
      from: i % 2 === 0 ? 'Данил' : 'Никита',
      from_id: i % 2 === 0 ? 'user1' : 'user2',
      text: i % 2 === 0 ? 'Созвон по проекту и дедлайн релиза сегодня?' : 'Да, по задаче отчёт и макет готовы для клиента.',
    }));
    const parsed = await normalizeRawTelegramExport(
      { name: 'WorkChat', type: 'personal_chat', id: 99, messages: workMessages },
      'Europe/Moscow',
      'json'
    );
    const result = analyzeChat(parsed, {
      personAId: 'user1',
      personBId: 'user2',
      personAName: 'Данил',
      personBName: 'Никита',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      timezone: 'Europe/Moscow',
      privacyMode: 'full',
      relationshipMode: 'auto',
    });

    expect(result.resolvedRelationshipMode).toBe('work');
    const shortSlides = buildStorySlides(result, 'short');
    const fullSlides = buildStorySlides(result, 'full');
    expect(shortSlides.length).toBeLessThan(fullSlides.length);
    expect(shortSlides.length).toBeGreaterThanOrEqual(7);
  });
});
