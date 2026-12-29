import type { ChatAnalyticsResult, StorySlideDescriptor } from '../types/wrapped';

const SHORT_MODE_KINDS = new Set<StorySlideDescriptor['kind']>([
  'cover',
  'one-number',
  'who-talks-more',
  'peak-day',
  'night-talks',
  'voice-vs-circles',
  'edits-and-rewrites',
  'photo-gallery',
  'phrase-of-year',
  'funny-dialogues',
  'warm-moments',
  'archetype-title',
  'summary-poster',
]);

export function buildStorySlides(
  analytics: ChatAnalyticsResult,
  mode: 'full' | 'short' = 'full'
): StorySlideDescriptor[] {
  const approvedMoments = analytics.curatedMoments.filter((m) => m.approved);
  const funnyMoments = approvedMoments.filter(
    (m) => m.category === 'dialogue' || m.category === 'unexpected'
  );
  const typoAndInsideMoments = approvedMoments.filter(
    (m) => m.category === 'typo' || m.category === 'inside_joke' || m.category === 'meme'
  );
  const warmMoments = approvedMoments.filter((m) => m.category === 'warm');
  const approvedNoms = analytics.nominations.filter((n) => n.approved);

  const showPersonalMedia =
    Boolean(analytics.liveMedia?.enabled) &&
    analytics.config.privacyMode !== 'no-quotes' &&
    analytics.config.privacyMode !== 'stats-only';
  const selectedPhotoCount = showPersonalMedia
    ? (analytics.liveMedia?.photos.filter((p) => p.selected !== false).length || 0)
    : 0;
  const selectedCircleOrVoiceCount = showPersonalMedia
    ? (analytics.liveMedia?.circles.filter((c) => c.selected !== false).length || 0) +
      (analytics.liveMedia?.voices.filter((v) => v.selected !== false).length || 0)
    : 0;
  const hasPhotos = selectedPhotoCount >= 2;
  const totalVoicesAndCircles =
    analytics.personA.voiceCount +
    analytics.personB.voiceCount +
    analytics.personA.videoCircleCount +
    analytics.personB.videoCircleCount;
  const totalEdited = analytics.personA.editedCount + analytics.personB.editedCount;
  const totalBursts = analytics.personA.burstCount + analytics.personB.burstCount;

  const slides: StorySlideDescriptor[] = [
    {
      id: 'cover',
      kind: 'cover',
      eyebrow: 'TELEGRAM WRAPPED · 2026',
      themeBg: '#F3F0E8',
      themeFg: '#0C0C0F',
      accent: '#FF2E17',
    },
    {
      id: 'one-number',
      kind: 'one-number',
      eyebrow: 'ВАШ ГОД В ОДНОМ ЧИСЛЕ',
      themeBg: '#121216',
      themeFg: '#F3F0E8',
      accent: '#8B6EFF',
    },
    {
      id: 'year-heatmap',
      kind: 'year-heatmap',
      eyebrow: 'КАЛЕНДАРЬ 365 ДНЕЙ',
      themeBg: '#0D0D10',
      themeFg: '#F3F0E8',
      accent: '#CCFF00',
    },
    {
      id: 'total-messages',
      kind: 'total-messages',
      eyebrow: 'МАСШТАБ ПЕРЕПИСКИ',
      themeBg: '#FFE600',
      themeFg: '#0C0C0F',
      accent: '#1E3BFF',
    },
    {
      id: 'quiz-guess',
      kind: 'quiz-guess',
      eyebrow: 'ПРОВЕРЬ ИНТУИЦИЮ',
      themeBg: '#141122',
      themeFg: '#F3F0E8',
      accent: '#00C4FF',
    },
    {
      id: 'who-talks-more',
      kind: 'who-talks-more',
      eyebrow: 'БАЛАНС ГОЛОСОВ',
      themeBg: '#0C0C0F',
      themeFg: '#F3F0E8',
      accent: '#00C4FF',
    },
    {
      id: 'words-written',
      kind: 'words-written',
      eyebrow: 'СИЛА СЛОВА',
      themeBg: '#F3F0E8',
      themeFg: '#0C0C0F',
      accent: '#FF2E17',
    },
  ];

  if (totalBursts >= 6) {
    slides.push({
      id: 'burst-and-tempo',
      kind: 'burst-and-tempo',
      eyebrow: 'ТЕМП И ЛЕСЕНКИ СООБЩЕНИЙ',
      themeBg: '#0F172A',
      themeFg: '#F3F0E8',
      accent: '#CCFF00',
    });
  }

  slides.push(
    {
      id: 'rhythm-clock',
      kind: 'rhythm-clock',
      eyebrow: 'ВАШ РИТМ ОБЩЕНИЯ',
      themeBg: '#090B10',
      themeFg: '#F3F0E8',
      accent: '#1EFF96',
    },
    {
      id: 'peak-month',
      kind: 'peak-month',
      eyebrow: 'САМЫЙ ГРОМКИЙ МЕСЯЦ',
      themeBg: '#FF2E17',
      themeFg: '#0C0C0F',
      accent: '#CCFF00',
    },
    {
      id: 'peak-day',
      kind: 'peak-day',
      eyebrow: 'САМЫЙ БЕЗУМНЫЙ ДЕНЬ',
      themeBg: '#0D0D10',
      themeFg: '#F3F0E8',
      accent: '#CCFF00',
    },
    {
      id: 'night-talks',
      kind: 'night-talks',
      eyebrow: 'НОЧНАЯ СМЕНА',
      themeBg: '#08091A',
      themeFg: '#F3F0E8',
      accent: '#8B6EFF',
    },
    {
      id: 'speed-and-initiator',
      kind: 'speed-and-initiator',
      eyebrow: 'КТО ПЕРВЫМ И КТО БЫСТРЕЕ',
      themeBg: '#00C4FF',
      themeFg: '#0C0C0F',
      accent: '#0C0C0F',
    }
  );

  if (totalVoicesAndCircles >= 10 || selectedCircleOrVoiceCount > 0) {
    slides.push({
      id: 'voice-vs-circles',
      kind: 'voice-vs-circles',
      eyebrow: 'ПОДКАСТ И КРУЖОЧКИ',
      themeBg: '#1C0E28',
      themeFg: '#F3F0E8',
      accent: '#CCFF00',
    });
  }

  if (totalEdited >= 6) {
    slides.push({
      id: 'edits-and-rewrites',
      kind: 'edits-and-rewrites',
      eyebrow: 'кнопка изменить',
      themeBg: '#290B58',
      themeFg: '#FFFBF2',
      accent: '#FF9E3B',
    });
  }

  slides.push({
    id: 'media-battle',
    kind: 'media-battle',
    eyebrow: 'МЕДИА, ФОТО И СТИКЕРЫ',
    themeBg: '#190D24',
    themeFg: '#F3F0E8',
    accent: '#FF6B00',
  });

  if (hasPhotos) {
    const galleryPages = selectedPhotoCount >= 6 ? 2 : 1;
    for (let i = 0; i < galleryPages; i++) {
      slides.push({
        id: i === 0 ? 'photo-gallery' : `photo-gallery-${i + 1}`,
        kind: 'photo-gallery',
        eyebrow: galleryPages > 1 ? `ФОТОАЛЬБОМ 2026 · ${i + 1}/${galleryPages}` : 'ФОТОАЛЬБОМ 2026',
        themeBg: i === 0 ? '#16161B' : '#F3F0E8',
        themeFg: i === 0 ? '#F3F0E8' : '#0C0C0F',
        accent: i === 0 ? '#FFE600' : '#FF2E17',
        itemIndex: i,
      });
    }
  }

  slides.push(
    {
      id: 'favorite-emojis',
      kind: 'favorite-emojis',
      eyebrow: 'ЯЗЫК ЭМОДЗИ И РЕАКЦИЙ',
      themeBg: '#F4EAF6',
      themeFg: '#0C0C0F',
      accent: '#FF2B8E',
    },
    {
      id: 'dict-a',
      kind: 'dict-a',
      eyebrow: `СЛОВАРЬ · ${analytics.personA.shortName.toUpperCase()}`,
      themeBg: '#F3F0E8',
      themeFg: '#0C0C0F',
      accent: '#FF2E17',
    },
    {
      id: 'dict-b',
      kind: 'dict-b',
      eyebrow: `СЛОВАРЬ · ${analytics.personB.shortName.toUpperCase()}`,
      themeBg: '#FFE600',
      themeFg: '#0C0C0F',
      accent: '#0C0C0F',
    },
    {
      id: 'phrase-of-year',
      kind: 'phrase-of-year',
      eyebrow: 'ФРАЗА ГОДА И ОБЩИЕ КОДЫ',
      themeBg: '#0C0C0F',
      themeFg: '#F3F0E8',
      accent: '#CCFF00',
    }
  );

  // Up to 2 slides for memes, inside jokes, and funny typos
  if (analytics.mainMemeOfTheYear || typoAndInsideMoments.length > 0) {
    const typoSlideCount = typoAndInsideMoments.length >= 2 ? 2 : 1;
    const typoThemes = [
      { bg: '#FF2E17', fg: '#F3F0E8', accent: '#FFE600' },
      { bg: '#FF6B00', fg: '#0C0C0F', accent: '#0C0C0F' },
    ];
    for (let i = 0; i < typoSlideCount; i++) {
      const th = typoThemes[i % typoThemes.length];
      slides.push({
        id: i === 0 ? 'meme-and-typos' : `meme-and-typos-${i + 1}`,
        kind: 'meme-and-typos',
        eyebrow: i === 0 ? 'МЕМЫ И ЗАБАВНЫЕ ОПЕЧАТКИ' : 'ЕЩЁ ОДИН ВНУТРЕННИЙ МЕМ',
        themeBg: th.bg,
        themeFg: th.fg,
        accent: th.accent,
        itemIndex: i,
      });
    }
  }

  // Up to 3 spotlight slides for funniest dialogues when rich chat has multiple scenes
  if (funnyMoments.length > 0 || analytics.totalLaughterMessages > 0) {
    const funnyCount = Math.min(3, Math.max(1, funnyMoments.length));
    const funnyThemes = [
      { bg: '#CCFF00', fg: '#0C0C0F', accent: '#CCFF00' },
      { bg: '#00C4FF', fg: '#0C0C0F', accent: '#00C4FF' },
      { bg: '#F3F0E8', fg: '#0C0C0F', accent: '#FF2E17' },
    ];
    for (let i = 0; i < funnyCount; i++) {
      const th = funnyThemes[i % funnyThemes.length];
      slides.push({
        id: i === 0 ? 'funny-dialogues' : `funny-dialogues-${i + 1}`,
        kind: 'funny-dialogues',
        eyebrow:
          funnyCount > 1 ? `ЗОЛОТОЙ ФОНД СМЕХА · ${i + 1}/${funnyCount}` : 'ЗОЛОТОЙ ФОНД СМЕХА',
        themeBg: th.bg,
        themeFg: th.fg,
        accent: th.accent,
        itemIndex: i,
      });
    }
  }

  // Up to 2 slides for warm moments
  if (analytics.totalLoveMessages > 0 || warmMoments.length > 0) {
    const warmCount = warmMoments.length >= 2 ? 2 : 1;
    const warmThemes = [
      { bg: '#1D0919', fg: '#F3F0E8', accent: '#FF2B8E' },
      { bg: '#2B0918', fg: '#F3F0E8', accent: '#FFE600' },
    ];
    for (let i = 0; i < warmCount; i++) {
      const th = warmThemes[i % warmThemes.length];
      slides.push({
        id: i === 0 ? 'warm-moments' : `warm-moments-${i + 1}`,
        kind: 'warm-moments',
        eyebrow:
          warmCount > 1 ? `ТЁПЛЫЕ МОМЕНТЫ · ${i + 1}/${warmCount}` : 'САМЫЕ ТЁПЛЫЕ МОМЕНТЫ',
        themeBg: th.bg,
        themeFg: th.fg,
        accent: th.accent,
        itemIndex: i,
      });
    }
  }

  if (analytics.topics.length > 0) {
    slides.push({
      id: 'topics',
      kind: 'topics',
      eyebrow: 'О ЧЁМ ВЫ ГОВОРИЛИ',
      themeBg: '#1E3BFF',
      themeFg: '#F3F0E8',
      accent: '#CCFF00',
    });
  }

  if (analytics.contrasts.length > 0) {
    slides.push({
      id: 'contrasts',
      kind: 'contrasts',
      eyebrow: 'КОНТРАСТЫ СТИЛЯ',
      themeBg: '#F3F0E8',
      themeFg: '#0C0C0F',
      accent: '#8B6EFF',
    });
  }

  // Split nominations across 2 slides if 5+ approved awards exist
  if (approvedNoms.length > 0) {
    slides.push({
      id: 'nominations',
      kind: 'nominations',
      eyebrow: approvedNoms.length >= 5 ? 'ПРЕМИЯ WRAPPED · ЧАСТЬ 1' : 'ПРЕМИЯ TELEGRAM WRAPPED',
      themeBg: '#0C0C0F',
      themeFg: '#F3F0E8',
      accent: '#FFE600',
      itemIndex: 0,
    });
    if (approvedNoms.length >= 5) {
      slides.push({
        id: 'nominations-2',
        kind: 'nominations',
        eyebrow: 'ПРЕМИЯ WRAPPED · ЧАСТЬ 2',
        themeBg: '#141122',
        themeFg: '#F3F0E8',
        accent: '#00C4FF',
        itemIndex: 1,
      });
    }
  }

  slides.push(
    {
      id: 'fun-facts',
      kind: 'fun-facts',
      eyebrow: 'НЕОЖИДАННЫЕ ФАКТЫ',
      themeBg: '#8B6EFF',
      themeFg: '#0C0C0F',
      accent: '#CCFF00',
    },
    {
      id: 'archetype-title',
      kind: 'archetype-title',
      eyebrow: analytics.archetypeTitle?.tag || 'звание года • 2026',
      themeBg: '#1640F2',
      themeFg: '#FFFFFF',
      accent: '#73F2E8',
    },
    {
      id: 'finale',
      kind: 'finale',
      eyebrow: 'СПАСИБО ЗА ЭТОТ ГОД',
      themeBg: '#0A0A0E',
      themeFg: '#F3F0E8',
      accent: '#1EFF96',
    },
    {
      id: 'summary-poster',
      kind: 'summary-poster',
      eyebrow: 'ИТОГИ ГОДА · 2026',
      themeBg: '#FFE600',
      themeFg: '#0C0C0F',
      accent: '#1E3BFF',
    }
  );

  if (mode === 'short') {
    const seenKinds = new Set<StorySlideDescriptor['kind']>();
    return slides.filter((s) => {
      if (!SHORT_MODE_KINDS.has(s.kind)) return false;
      if (seenKinds.has(s.kind)) return false;
      seenKinds.add(s.kind);
      return true;
    });
  }

  return slides;
}
