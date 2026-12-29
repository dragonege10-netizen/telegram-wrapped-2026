import { useRef, useState } from 'react';
import {
  formatDurationRu,
  formatNumberRu,
  pluralizeRu,
} from '../../utils/formatters';
import {
  AnimatedNumber,
  CornerTargetRings,
  EditorialSwirlBackdrop,
  FlutedWave,
  PosterReveal,
  QuotePosterCard,
} from './PosterPrimitives';
import type { SlideRenderProps } from './SlidesPart1';

function VoiceAndCirclesSlide({ slide, data, exportMode = false }: SlideRenderProps) {
  const { personA, personB, config } = data;
  const totalMinutes = Math.max(1, Math.round(data.totalVoiceAndCirclesSeconds / 60));
  const podcastEpisodes = Math.max(1, Math.round(totalMinutes / 22));
  const showPersonalMedia =
    Boolean(data.liveMedia?.enabled) &&
    config.privacyMode !== 'no-quotes' &&
    config.privacyMode !== 'stats-only';
  const circles = showPersonalMedia
    ? (data.liveMedia?.circles.filter((c) => c.selected !== false) || []).slice(0, 3)
    : [];
  const voice = showPersonalMedia
    ? data.liveMedia?.voices.find((v) => v.selected !== false) || data.liveMedia?.voices[0]
    : undefined;

  const [playingCircleId, setPlayingCircleId] = useState<number | null>(null);
  const [playingVoice, setPlayingVoice] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const toggleVoice = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!voice?.audioUrl) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(voice.audioUrl);
      audioRef.current.onended = () => setPlayingVoice(false);
      audioRef.current.onerror = () => setPlayingVoice(false);
    }
    if (playingVoice) {
      audioRef.current.pause();
      setPlayingVoice(false);
    } else {
      void audioRef.current.play().catch(() => setPlayingVoice(false));
      setPlayingVoice(true);
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: '#180B26',
        color: '#F3F0E8',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '58px 22px 64px',
        overflow: 'hidden',
      }}
    >
      <FlutedWave colors={['#CCFF00', '#00C4FF', '#8B6EFF']} height="22%" />

      <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
        <span
          style={{
            display: 'inline-block',
            background: '#0C0C0F',
            color: '#CCFF00',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: 999,
          }}
        >
          {slide.eyebrow}
        </span>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, lineHeight: 1.06, margin: '8px 0 0' }}>
          Ваш личный видео-подкаст
        </h2>
      </PosterReveal>

      <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
        <div
          style={{
            fontFamily: 'var(--font-brutal)',
            fontSize: 58,
            lineHeight: 0.92,
            color: '#CCFF00',
            textShadow: '4px 4px 0 #0C0C0F',
          }}
        >
          {formatDurationRu(data.totalVoiceAndCirclesSeconds)}
        </div>
        <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 8 }}>
          живого голоса и кружочков — это примерно{' '}
          <span style={{ color: '#00C4FF' }}>
            {podcastEpisodes} {pluralizeRu(podcastEpisodes, 'серия', 'серии', 'серий')}
          </span>{' '}
          сериала!
        </div>

        {(circles.length > 0 || voice) && (
          <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
            {circles.length > 0 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                {circles.map((c) => {
                  const isPlaying = !exportMode && playingCircleId === c.id && c.videoUrl;
                  return (
                    <div key={c.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                      <button
                        type="button"
                        data-no-tap
                        onClick={(e) => {
                          e.stopPropagation();
                          if (c.videoUrl) setPlayingCircleId(isPlaying ? null : c.id);
                        }}
                        title={`${c.authorName} · ${c.dateLabel} · ${c.reason}`}
                        style={{
                          width: 74,
                          height: 74,
                          borderRadius: 999,
                          padding: 0,
                          border: isPlaying ? '3px solid #FF2B8E' : '3px solid #CCFF00',
                          overflow: 'hidden',
                          background: '#0C0C0F',
                          cursor: c.videoUrl ? 'pointer' : 'default',
                          position: 'relative',
                          boxShadow: '0 8px 18px rgba(0,0,0,0.45)',
                        }}
                      >
                        {isPlaying ? (
                          <video
                            src={c.videoUrl}
                            autoPlay
                            loop
                            playsInline
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : c.thumbUrl ? (
                          <>
                            <img
                              src={c.thumbUrl}
                              alt={c.dateLabel}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            {c.videoUrl && !exportMode && (
                              <span
                                style={{
                                  position: 'absolute',
                                  right: 4,
                                  bottom: 4,
                                  background: 'rgba(12,12,15,0.85)',
                                  color: '#CCFF00',
                                  borderRadius: 999,
                                  padding: '2px 5px',
                                  fontSize: 9,
                                  fontWeight: 800,
                                }}
                              >
                                ▶
                              </span>
                            )}
                          </>
                        ) : null}
                      </button>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: 'rgba(243,240,232,0.78)' }}>
                        {c.authorName} · {c.dateLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {voice && !exportMode && (
              <button
                type="button"
                data-no-tap
                onClick={toggleVoice}
                style={{
                  alignSelf: 'flex-start',
                  background: playingVoice ? '#CCFF00' : 'rgba(255,255,255,0.1)',
                  color: playingVoice ? '#0C0C0F' : '#F3F0E8',
                  border: '1.5px solid rgba(204,255,0,0.5)',
                  borderRadius: 999,
                  padding: '8px 14px',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {playingVoice
                  ? '⏸ Пауза голосового'
                  : `▶ Послушать ГС (${voice.authorName}, ${formatDurationRu(voice.durationSeconds)})`}
              </button>
            )}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
          <div style={{ background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(0,196,255,0.35)', borderRadius: 14, padding: '10px 12px' }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#00C4FF' }}>{personA.shortName}</div>
            <div style={{ fontSize: 12.5, marginTop: 4 }}>🎙️ {personA.voiceCount} ГС · 🎥 {personA.videoCircleCount} круж.</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,43,142,0.35)', borderRadius: 14, padding: '10px 12px' }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#FF2B8E' }}>{personB.shortName}</div>
            <div style={{ fontSize: 12.5, marginTop: 4 }}>🎙️ {personB.voiceCount} ГС · 🎥 {personB.videoCircleCount} круж.</div>
          </div>
        </div>
      </PosterReveal>

      <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ fontSize: 12, opacity: 0.78 }}>
          {data.totalCallsCount > 0
            ? `Плюс ${data.totalCallsCount} созвонов в Telegram ещё на ${formatDurationRu(data.totalCallsSeconds)}`
            : 'Кружочки и голосовые — лучший способ передать живую интонацию.'}
        </div>
      </PosterReveal>
    </div>
  );
}

function MediaBattleSlide({ slide, data, exportMode = false }: SlideRenderProps) {
  const { personA, personB, config } = data;
  const showPersonalMedia =
    Boolean(data.liveMedia?.enabled) &&
    config.privacyMode !== 'no-quotes' &&
    config.privacyMode !== 'stats-only';
  const stickers = showPersonalMedia ? data.liveMedia?.stickers.slice(0, 4) || [] : [];

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: '#170B22',
        color: '#F3F0E8',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '58px 22px 64px',
        overflow: 'hidden',
      }}
    >
      <FlutedWave colors={['#FF6B00', '#FF2B8E', '#8B6EFF']} height="24%" />

      <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
        <span
          style={{
            background: '#FF6B00',
            color: '#0C0C0F',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: 999,
          }}
        >
          {slide.eyebrow}
        </span>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, margin: '8px 0 0', lineHeight: 1.08 }}>
          Больше, чем просто текст
        </h2>
      </PosterReveal>

      <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 8 }}>
        {[
          {
            label: '🎙️ Голосовые',
            a: `${personA.voiceCount}`,
            b: `${personB.voiceCount}`,
            sub: `Всего: ${formatDurationRu(personA.voiceSeconds + personB.voiceSeconds)}`,
          },
          {
            label: '🎥 Кружочки',
            a: `${personA.videoCircleCount}`,
            b: `${personB.videoCircleCount}`,
            sub: `Всего: ${formatDurationRu(personA.videoCircleSeconds + personB.videoCircleSeconds)}`,
          },
          {
            label: '📸 Фотографии',
            a: `${personA.photoCount}`,
            b: `${personB.photoCount}`,
            sub: `Видеофайлы: ${personA.videoFileCount + personB.videoFileCount}`,
          },
          {
            label: '🎭 Стикеры',
            a: `${personA.stickerCount}`,
            b: `${personB.stickerCount}`,
            sub: data.totalCallsCount > 0 ? `Звонков: ${data.totalCallsCount}` : 'Безмолвные эмоции',
          },
        ].map((row) => (
          <div
            key={row.label}
            style={{
              background: 'rgba(12,12,15,0.68)',
              border: '1.5px solid rgba(255,255,255,0.14)',
              borderRadius: 15,
              padding: '9px 13px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, fontSize: 13.5 }}>
              <span>{row.label}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#CCFF00', fontSize: 12.5 }}>
                {personA.shortName}: {row.a} · {personB.shortName}: {row.b}
              </span>
            </div>
            <div style={{ fontSize: 11, opacity: 0.68, marginTop: 2 }}>{row.sub}</div>
          </div>
        ))}

        {stickers.length > 0 && (
          <div
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1.5px solid rgba(255,230,0,0.4)',
              borderRadius: 14,
              padding: '7px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span style={{ fontSize: 11.5, fontWeight: 800, color: '#FFE600' }}>Ваши стикеры:</span>
            <div style={{ display: 'flex', gap: 8 }}>
              {stickers.map((st, idx) => (
                <img
                  key={idx}
                  src={st.url}
                  alt={st.emoji}
                  style={{ width: 34, height: 34, objectFit: 'contain' }}
                />
              ))}
            </div>
          </div>
        )}
      </PosterReveal>

      <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ fontSize: 12, color: '#FFE600', fontWeight: 700 }}>
          Аудио и кружочков на {formatDurationRu(data.totalVoiceAndCirclesSeconds)} — целый мини-подкаст!
        </div>
      </PosterReveal>
    </div>
  );
}

export function renderSlidePart2({ slide, data, exportMode = false }: SlideRenderProps) {
  const { personA, personB, config } = data;

  switch (slide.kind) {
    case 'night-talks':
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#08091A',
            color: '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          {/* Starfield dots */}
          <svg
            viewBox="0 0 360 640"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 0.5,
              pointerEvents: 'none',
            }}
          >
            {[
              [40, 80, 2], [290, 95, 2.5], [180, 140, 1.5], [70, 260, 2], [310, 290, 2.5],
              [45, 420, 1.8], [320, 490, 2], [130, 560, 2.2],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#CCFF00" />
            ))}
            <circle cx="290" cy="130" r="38" fill="#8B6EFF" opacity="0.22" />
          </svg>

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#8B6EFF' }}>
              {slide.eyebrow} · 00:00 — 06:00
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, lineHeight: 1.06, margin: '8px 0 0' }}>
              Когда город спит, чат просыпается
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 64,
                fontWeight: 900,
                color: '#CCFF00',
                lineHeight: 0.95,
              }}
            >
              <AnimatedNumber value={data.nightTalks.totalNightMessages} exportMode={exportMode} />
            </div>
            <div style={{ fontSize: 14, marginTop: 6, color: 'rgba(243,240,232,0.8)' }}>
              ночных сообщений ({data.nightTalks.sharePercent}% от всех) · Главная сова:{' '}
              <strong style={{ color: '#8B6EFF' }}>{data.nightTalks.nightInitiatorName}</strong>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            {data.nightTalks.latestQuote ? (
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#CCFF00', marginBottom: 6 }}>
                  САМОЕ ПОЗДНЕЕ В {data.nightTalks.latestMessageTime} ({data.nightTalks.latestMessageDate})
                </div>
                <QuotePosterCard
                  line={data.nightTalks.latestQuote}
                  privacyMode={config.privacyMode}
                  accent="#8B6EFF"
                  dark
                />
              </div>
            ) : (
              <div style={{ fontSize: 13.5, opacity: 0.78 }}>
                Вы берегли сон, но ночные искры всё равно случались!
              </div>
            )}
          </PosterReveal>
        </div>
      );

    case 'speed-and-initiator': {
      const faster =
        (personA.medianReplySeconds ?? 99999) <= (personB.medianReplySeconds ?? 99999)
          ? personA
          : personB;
      const starter =
        personA.conversationStarts >= personB.conversationStarts ? personA : personB;

      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#00C4FF',
            color: '#0C0C0F',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <PosterReveal exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700 }}>
              {slide.eyebrow}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 27, lineHeight: 1.06, margin: '6px 0 0' }}>
              Рефлексы и инициатива
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ display: 'grid', gap: 12 }}>
            <div
              style={{
                background: '#0C0C0F',
                color: '#F3F0E8',
                borderRadius: 18,
                padding: 16,
              }}
            >
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#CCFF00', marginBottom: 4 }}>
                СКОРОСТЬ ОТВЕТА (МЕДИАНА)
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 8 }}>
                {faster.shortName} отвечает быстрее!
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
                <span>
                  {personA.shortName}: <strong>{formatDurationRu(personA.medianReplySeconds)}</strong>
                </span>
                <span>
                  {personB.shortName}: <strong>{formatDurationRu(personB.medianReplySeconds)}</strong>
                </span>
              </div>
            </div>

            <div
              style={{
                background: '#F3F0E8',
                color: '#0C0C0F',
                border: '2px solid #0C0C0F',
                borderRadius: 18,
                padding: 16,
                boxShadow: '5px 5px 0 #0C0C0F',
              }}
            >
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>
                ИНИЦИАТОР ПОСЛЕ ПАУЗЫ ≥ 4 ЧАСОВ
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 21, fontWeight: 800, marginBottom: 8 }}>
                {starter.shortName} пишет первым чаще
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 700 }}>
                <span>
                  {personA.shortName}: {personA.conversationStarts}×
                </span>
                <span>
                  {personB.shortName}: {personB.conversationStarts}×
                </span>
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.85 }}>
              Вопросы за период: {personA.shortName} ({formatNumberRu(personA.questionCount)}) vs{' '}
              {personB.shortName} ({formatNumberRu(personB.questionCount)})
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'voice-vs-circles':
      return <VoiceAndCirclesSlide slide={slide} data={data} exportMode={exportMode} />;

    case 'media-battle':
      return <MediaBattleSlide slide={slide} data={data} exportMode={exportMode} />;

    case 'photo-gallery': {
      const pageIdx = slide.itemIndex || 0;
      const selectedPhotos =
        data.liveMedia?.photos.filter((p) => p.selected !== false) || [];
      const photos = selectedPhotos.slice(pageIdx * 4, pageIdx * 4 + 4);
      const isDark = (slide.themeBg || '#16161B') === '#16161B';
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: slide.themeBg || '#16161B',
            color: slide.themeFg || '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          {isDark ? (
            <CornerTargetRings ringColor="#FFE600" strokeWidth={10} />
          ) : (
            <div
              className="halftone-dots"
              style={{
                position: 'absolute',
                right: -8,
                bottom: 40,
                width: 150,
                height: 150,
                color: '#FF2E17',
                opacity: 0.35,
                pointerEvents: 'none',
              }}
            />
          )}

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <span
              style={{
                display: 'inline-block',
                background: isDark ? '#FFE600' : '#0C0C0F',
                color: isDark ? '#0C0C0F' : '#FFE600',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: 999,
              }}
            >
              {slide.eyebrow}
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, lineHeight: 1.06, margin: '8px 0 0' }}>
              {pageIdx === 0 ? 'Лучшие кадры года' : 'И ещё яркие кадры'}
            </h2>
          </PosterReveal>

          <PosterReveal
            delay={0.12}
            exportMode={exportMode}
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
            }}
          >
            {photos.map((p, idx) => (
              <div
                key={p.id}
                style={{
                  background: '#FFFFFF',
                  color: '#0C0C0F',
                  border: '2px solid #0C0C0F',
                  borderRadius: 12,
                  padding: '5px 5px 8px',
                  transform: idx % 2 === 0 ? 'rotate(-1.2deg)' : 'rotate(1.2deg)',
                  boxShadow:
                    idx % 2 === 0
                      ? `4px 4px 0 ${isDark ? '#FFE600' : '#FF2E17'}`
                      : `4px 4px 0 ${isDark ? '#00C4FF' : '#0C0C0F'}`,
                }}
              >
                <img
                  src={p.url}
                  alt={p.dateLabel}
                  style={{
                    width: '100%',
                    height: 106,
                    objectFit: 'cover',
                    borderRadius: 7,
                    display: 'block',
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 9.5,
                    fontWeight: 800,
                    marginTop: 5,
                    padding: '0 2px',
                  }}
                >
                  <span>{p.authorName}</span>
                  <span>{p.dateLabel}</span>
                </div>
                {(p.caption || p.reason) && (
                  <div
                    style={{
                      fontSize: 9.5,
                      color: '#3A3A44',
                      fontWeight: 600,
                      marginTop: 2,
                      padding: '0 2px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {p.caption ? `«${p.caption}»` : p.reason}
                  </div>
                )}
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>
              Всего за период: {formatNumberRu(personA.photoCount + personB.photoCount)} фотографий
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'favorite-emojis':
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#F4EAF6',
            color: '#0C0C0F',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <PosterReveal exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: '#FF2B8E' }}>
              {slide.eyebrow}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 27, lineHeight: 1.06, margin: '6px 0 0' }}>
              Главные эмоции года
            </h2>
          </PosterReveal>

          {/* Big featured emojis */}
          <PosterReveal delay={0.12} exportMode={exportMode}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 10,
              }}
            >
              {(data.topEmojis.length > 0 ? data.topEmojis.slice(0, 6) : [{ emoji: '💬', count: data.totalMessages }]).map(
                (item, idx) => (
                  <div
                    key={`${item.emoji}-${idx}`}
                    style={{
                      background: idx === 0 ? '#0C0C0F' : '#FFFFFF',
                      color: idx === 0 ? '#CCFF00' : '#0C0C0F',
                      border: '2px solid #0C0C0F',
                      borderRadius: 18,
                      padding: '12px 8px',
                      textAlign: 'center',
                      boxShadow: idx === 0 ? '4px 4px 0 #FF2B8E' : '3px 3px 0 #0C0C0F',
                    }}
                  >
                    <div style={{ fontSize: 34, lineHeight: 1.1 }}>{item.emoji}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 800, marginTop: 4 }}>
                      {formatNumberRu(item.count)}
                    </div>
                  </div>
                )
              )}
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ display: 'grid', gap: 8 }}>
            {data.liveMedia?.enabled && data.liveMedia.stickers.length > 0 && (
              <div
                style={{
                  background: '#FFFFFF',
                  border: '2px solid #0C0C0F',
                  borderRadius: 14,
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 11.5, fontWeight: 800 }}>Топ стикеры:</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  {data.liveMedia.stickers.slice(0, 4).map((st, idx) => (
                    <img
                      key={idx}
                      src={st.url}
                      alt={st.emoji}
                      style={{ width: 40, height: 40, objectFit: 'contain' }}
                    />
                  ))}
                </div>
              </div>
            )}
            {data.topReactions.length > 0 && (
              <div
                style={{
                  background: '#FFFFFF',
                  border: '2px solid #0C0C0F',
                  borderRadius: 14,
                  padding: '9px 12px',
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                Топ-реакции на сообщения:{' '}
                {data.topReactions.slice(0, 4).map((r) => `${r.emoji} (${r.count})`).join(' · ')}
              </div>
            )}
            {data.topStickerEmojis.length > 0 && (
              <div
                style={{
                  background: '#FFE600',
                  border: '2px solid #0C0C0F',
                  borderRadius: 14,
                  padding: '9px 12px',
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                Настроение стикеров:{' '}
                {data.topStickerEmojis.slice(0, 4).map((s) => `${s.emoji} ${s.count}`).join('  ')}
              </div>
            )}
          </PosterReveal>
        </div>
      );

    case 'dict-a':
    case 'dict-b': {
      const person = slide.kind === 'dict-a' ? personA : personB;
      const isA = slide.kind === 'dict-a';
      const bg = isA ? '#F3F0E8' : '#FFE600';
      const dotColor = isA ? '#FF2E17' : '#1E3BFF';

      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: bg,
            color: '#0C0C0F',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          {/* Red/Blue halftone corner dots inspired by Reference 1 ("Top Genres") */}
          <div
            className="halftone-dots"
            style={{
              position: 'absolute',
              right: -10,
              bottom: 40,
              width: 150,
              height: 170,
              color: dotColor,
              opacity: 0.45,
              pointerEvents: 'none',
            }}
          />

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: dotColor }}>
              {slide.eyebrow}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, lineHeight: 1.06, margin: '6px 0 0' }}>
              Фирменный лексикон: {person.shortName}
            </h2>
          </PosterReveal>

          {/* Stacked brutalist black blocks (Reference 1!) */}
          <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 7 }}>
            {person.topWords.slice(0, 5).map((item, idx) => (
              <div key={item.word} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: 14, width: 18 }}>
                  {idx + 1}
                </span>
                <span
                  style={{
                    background: '#0C0C0F',
                    color: isA ? '#F3F0E8' : '#FFE600',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    fontSize: idx === 0 ? 22 : 18,
                    padding: '5px 12px',
                    borderRadius: 6,
                    textTransform: 'lowercase',
                  }}
                >
                  {item.word}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700 }}>
                  {item.count}×
                </span>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 6 }}>
            {person.topBigrams.length > 0 && (
              <div
                style={{
                  background: '#FFFFFF',
                  border: '2px solid #0C0C0F',
                  borderRadius: 12,
                  padding: '8px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Любимые связки:{' '}
                {person.topBigrams.slice(0, 3).map((b) => `«${b.phrase}»`).join(', ')}
              </div>
            )}
            {person.topAddresses.length > 0 && (
              <div
                style={{
                  background: '#0C0C0F',
                  color: '#CCFF00',
                  borderRadius: 12,
                  padding: '8px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Характерное обращение: «{person.topAddresses[0].term}» ({person.topAddresses[0].count}×)
              </div>
            )}
          </PosterReveal>
        </div>
      );
    }

    case 'phrase-of-year':
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#0C0C10',
            color: '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <EditorialSwirlBackdrop lineColor="#F3F0E8" accentColor="#CCFF00" opacity={0.36} />

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <span
              style={{
                display: 'inline-block',
                background: '#CCFF00',
                color: '#0C0C0F',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: 999,
              }}
            >
              {slide.eyebrow}
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 23, lineHeight: 1.1, margin: '8px 0 0' }}>
              Фраза, которую понимаете только вы двое
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                background: '#CCFF00',
                color: '#0C0C0F',
                borderRadius: 22,
                padding: '20px 18px',
                border: '2.5px solid #0C0C0F',
                boxShadow: '7px 7px 0 #00C4FF',
                transform: 'rotate(-1deg)',
              }}
            >
              <div
                style={{
                  fontFamily: 'var(--font-brutal)',
                  fontSize: 28,
                  lineHeight: 1.08,
                  wordBreak: 'break-word',
                }}
              >
                «{data.phraseOfTheYear?.phrase || 'на связи'}»
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, marginTop: 10 }}>
                {data.phraseOfTheYear?.explanation ||
                  'Общий культурный код вашего 2026 года.'}
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {data.sharedCatchphrases.slice(1, 6).map((cp) => (
                <span
                  key={cp.phrase}
                  style={{
                    background: 'rgba(12,12,16,0.82)',
                    border: '1.5px solid rgba(204,255,0,0.35)',
                    borderRadius: 999,
                    padding: '6px 11px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  «{cp.phrase}» · {cp.totalCount}×
                </span>
              ))}
            </div>
          </PosterReveal>
        </div>
      );

    case 'meme-and-typos': {
      const idx = slide.itemIndex || 0;
      const typoPool = data.curatedMoments.filter(
        (m) =>
          m.approved &&
          (m.category === 'typo' || m.category === 'inside_joke' || m.category === 'meme')
      );
      const typoMoment = typoPool[idx] || typoPool[0];
      const bg = slide.themeBg || '#FF2E17';
      const fg = slide.themeFg || '#F3F0E8';
      const accent = slide.accent || '#FFE600';

      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: bg,
            color: fg,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <PosterReveal exportMode={exportMode}>
            <span
              style={{
                background: idx === 0 ? '#FFE600' : '#0C0C0F',
                color: idx === 0 ? '#0C0C0F' : '#FFE600',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: 999,
              }}
            >
              {slide.eyebrow}
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, lineHeight: 1.05, margin: '10px 0 0' }}>
              {idx === 0
                ? data.mainMemeOfTheYear?.title || typoMoment?.title || 'Смешные моменты на скорости'
                : typoMoment?.title || 'Ещё одна яркая деталь'}
            </h2>
            {idx === 0 && data.mainMemeOfTheYear && (
              <p style={{ margin: '6px 0 0', fontSize: 12.5, opacity: 0.9 }}>
                {data.mainMemeOfTheYear.explanation}
              </p>
            )}
          </PosterReveal>

          <PosterReveal delay={0.14} exportMode={exportMode} style={{ display: 'grid', gap: 9 }}>
            {typoMoment ? (
              typoMoment.lines.slice(0, 3).map((line, i) => (
                <QuotePosterCard
                  key={`${line.messageId}-${i}`}
                  line={line}
                  privacyMode={config.privacyMode}
                  accent={accent === '#0C0C0F' ? '#FFE600' : accent}
                  dark
                />
              ))
            ) : data.mainMemeOfTheYear?.quote ? (
              <QuotePosterCard
                line={data.mainMemeOfTheYear.quote}
                privacyMode={config.privacyMode}
                accent="#FFE600"
                dark
              />
            ) : null}
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: idx === 0 ? '#FFE600' : '#0C0C0F', fontWeight: 700 }}>
              Редактировали на ходу: {formatNumberRu(personA.editedCount + personB.editedCount)}{' '}
              {pluralizeRu(
                personA.editedCount + personB.editedCount,
                'раз',
                'раза',
                'раз'
              )}
            </div>
          </PosterReveal>
        </div>
      );
    }

    default:
      return null;
  }
}
