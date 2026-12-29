import { useRef, useState } from 'react';
import {
  formatDurationRu,
  formatNumberRu,
  maskQuoteForPrivacy,
  pluralizeRu,
} from '../../utils/formatters';
import {
  AnimatedNumber,
  ChromeSculpture,
  LuminousPosterShell,
  PosterHeadline,
  PosterPunchline,
  PosterReveal,
  QuotePosterCard,
} from './PosterPrimitives';
import type { SlideRenderProps } from './SlidesPart1';

function VoiceAndCirclesSlide({
  data,
  slideNumber,
  totalSlides,
  exportMode = false,
}: SlideRenderProps) {
  const { personA, personB, config } = data;
  const totalCircles = personA.videoCircleCount + personB.videoCircleCount;
  const totalVoices = personA.voiceCount + personB.voiceCount;
  const heroCount = totalCircles >= 5 ? totalCircles : totalVoices;
  const heroUnit =
    totalCircles >= 5
      ? pluralizeRu(heroCount, 'кружок отправлен', 'кружка отправлено', 'кружков отправлено')
      : pluralizeRu(heroCount, 'голосовое записано', 'голосовых записано', 'голосовых записано');
  const totalMinutes = Math.max(1, Math.round(data.totalVoiceAndCirclesSeconds / 60));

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
    <LuminousPosterShell
      theme="mint"
      tag={totalCircles >= 5 ? 'видеосообщения' : 'голосовые'}
      slideNumber={slideNumber}
      totalSlides={totalSlides}
    >
      <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
        <PosterHeadline fontSize={74}>
          <AnimatedNumber value={heroCount} exportMode={exportMode} />
        </PosterHeadline>
      </PosterReveal>

      <div style={{ position: 'relative', zIndex: 2 }}>
        <ChromeSculpture
          shape="play-circle"
          theme="mint"
          size={circles.length > 0 || voice ? 132 : 172}
          exportMode={exportMode}
        />

        {(circles.length > 0 || voice) && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
            {circles.map((c) => {
              const isPlaying = !exportMode && playingCircleId === c.id && c.videoUrl;
              return (
                <button
                  key={c.id}
                  type="button"
                  data-no-tap
                  onClick={(e) => {
                    e.stopPropagation();
                    if (c.videoUrl) setPlayingCircleId(isPlaying ? null : c.id);
                  }}
                  title={`${c.authorName} · ${c.dateLabel} · ${c.reason}`}
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 999,
                    padding: 0,
                    border: isPlaying ? '2.5px solid #D90B6C' : '2px solid #120C28',
                    overflow: 'hidden',
                    background: '#120C28',
                    cursor: c.videoUrl ? 'pointer' : 'default',
                    position: 'relative',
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
                    <img
                      src={c.thumbUrl}
                      alt={c.dateLabel}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span style={{ color: '#FFF', fontSize: 18 }}>▶</span>
                  )}
                </button>
              );
            })}
            {voice && !exportMode && (
              <button
                type="button"
                data-no-tap
                onClick={toggleVoice}
                style={{
                  background: playingVoice ? '#120C28' : 'rgba(255,255,255,0.65)',
                  color: playingVoice ? '#62FDE2' : '#120C28',
                  border: '1.5px solid #120C28',
                  borderRadius: 999,
                  padding: '6px 12px',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {playingVoice ? '❚❚ пауза' : `▶ гс ${formatDurationRu(voice.durationSeconds)}`}
              </button>
            )}
          </div>
        )}
      </div>

      <PosterReveal delay={0.18} exportMode={exportMode}>
        <PosterPunchline>
          {heroUnit} за год — всего на {totalMinutes}{' '}
          {pluralizeRu(totalMinutes, 'минуту', 'минуты', 'минут')}.{' '}
          {totalCircles >= 5 ? 'в главной роли вы и потолок.' : 'ваш личный подкаст для двоих.'}
        </PosterPunchline>
      </PosterReveal>
    </LuminousPosterShell>
  );
}

export function renderSlidePart2({
  slide,
  data,
  slideNumber,
  totalSlides,
  exportMode = false,
}: SlideRenderProps) {
  const { personA, personB, config } = data;

  switch (slide.kind) {
    case 'night-talks':
      return (
        <LuminousPosterShell
          theme="violet"
          tag="ночные разговоры"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={74}>
              <AnimatedNumber value={data.nightTalks.totalNightMessages} exportMode={exportMode} />
            </PosterHeadline>
          </PosterReveal>

          <ChromeSculpture shape="moon" theme="violet" size={166} exportMode={exportMode} />

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              ночных сообщений с 00:00 до 06:00 ({data.nightTalks.sharePercent}% года). самая
              глубокая реплика в {data.nightTalks.latestMessageTime} от {data.nightTalks.nightInitiatorName}.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );

    case 'speed-and-initiator': {
      const initWinner =
        personA.conversationStarts >= personB.conversationStarts ? personA : personB;
      const faster =
        personA.medianReplySeconds !== null && personB.medianReplySeconds !== null
          ? personA.medianReplySeconds <= personB.medianReplySeconds
            ? personA
            : personB
          : personA;

      return (
        <LuminousPosterShell
          theme="tangerine"
          tag="реакция и старт"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={44}>КТО ПЕРВЫМ</PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 11 }}>
            <div
              style={{
                background: '#FFFDF7',
                color: '#120B29',
                border: '1.5px solid #120B29',
                borderRadius: 18,
                padding: '14px 15px',
                boxShadow: '0 8px 18px rgba(18,11,41,0.14)',
              }}
            >
              <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#4C4663' }}>
                начинает диалог после паузы ≥ 4ч
              </div>
              <div style={{ fontFamily: 'var(--font-poster)', fontSize: 32, lineHeight: 1.05, marginTop: 4 }}>
                {initWinner.shortName.toUpperCase()}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, marginTop: 5 }}>
                {personA.shortName}: {personA.conversationStarts}× · {personB.shortName}: {personB.conversationStarts}×
              </div>
            </div>

            <div
              style={{
                background: '#120B29',
                color: '#FFFFFF',
                borderRadius: 18,
                padding: '14px 15px',
                boxShadow: '0 10px 22px rgba(18,11,41,0.22)',
              }}
            >
              <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#FFB443' }}>
                медиана ответа в активной беседе
              </div>
              <div style={{ fontFamily: 'var(--font-poster)', fontSize: 32, lineHeight: 1.05, marginTop: 4 }}>
                {faster.shortName.toUpperCase()} · {formatDurationRu(faster.medianReplySeconds)}
              </div>
              <div style={{ fontSize: 12.5, color: '#E2DCF5', marginTop: 5 }}>
                {personA.shortName}: {formatDurationRu(personA.medianReplySeconds)} · {personB.shortName}:{' '}
                {formatDurationRu(personB.medianReplySeconds)}
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {faster.shortName} держит телефон ближе всего, а {initWinner.shortName} чаще приносит
              новости первым.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'voice-vs-circles':
      return (
        <VoiceAndCirclesSlide
          slide={slide}
          data={data}
          slideNumber={slideNumber}
          totalSlides={totalSlides}
          exportMode={exportMode}
        />
      );

    case 'edits-and-rewrites': {
      const totalEdited = personA.editedCount + personB.editedCount;
      const editLeader = personA.editedCount >= personB.editedCount ? personA : personB;
      return (
        <LuminousPosterShell
          theme="violet"
          tag="кнопка «изменить»"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={78}>
              <AnimatedNumber value={totalEdited} exportMode={exportMode} />
            </PosterHeadline>
          </PosterReveal>

          <ChromeSculpture shape="bubble" theme="violet" size={168} exportMode={exportMode} />

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              сообщений переписаны уже после отправки. главный перфекционист — {editLeader.shortName} (
              {editLeader.editedCount}×). зато сколько интриги в «печатает...».
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'media-battle': {
      const photosTotal = personA.photoCount + personB.photoCount;
      const stickersTotal = personA.stickerCount + personB.stickerCount;
      return (
        <LuminousPosterShell
          theme="cobalt"
          tag="медиа и стикеры"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={68}>
              <AnimatedNumber value={data.totalMediaCount} exportMode={exportMode} />
            </PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div
              style={{
                background: '#FFFDF7',
                color: '#120B29',
                border: '1.5px solid #120B29',
                borderRadius: 18,
                padding: '14px 12px',
                boxShadow: '0 8px 20px rgba(0,0,0,0.22)',
              }}
            >
              <div style={{ fontSize: 22, marginBottom: 4 }}>📸</div>
              <div style={{ fontFamily: 'var(--font-poster)', fontSize: 38, lineHeight: 0.95 }}>
                {formatNumberRu(photosTotal)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#4C4663', marginTop: 5 }}>
                фото · {personA.shortName} {personA.photoCount} / {personB.shortName} {personB.photoCount}
              </div>
            </div>
            <div
              style={{
                background: '#FFFDF7',
                color: '#120B29',
                border: '1.5px solid #120B29',
                borderRadius: 18,
                padding: '14px 12px',
                boxShadow: '0 8px 20px rgba(0,0,0,0.22)',
              }}
            >
              <div style={{ fontSize: 22, marginBottom: 4 }}>🪩</div>
              <div style={{ fontFamily: 'var(--font-poster)', fontSize: 38, lineHeight: 0.95 }}>
                {formatNumberRu(stickersTotal)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#4C4663', marginTop: 5 }}>
                стикеров · вместо тысячи слов
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              файлов, фото, стикеров и кружочков улетело за год. без картинок этот чат был бы
              совсем другим.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'photo-gallery': {
      const pageIdx = slide.itemIndex || 0;
      const selectedPhotos = (data.liveMedia?.photos || []).filter((p) => p.selected !== false);
      const photos = selectedPhotos.slice(pageIdx * 4, pageIdx * 4 + 4);
      const theme = pageIdx === 0 ? 'obsidian' : 'lime';

      return (
        <LuminousPosterShell
          theme={theme}
          tag={pageIdx === 0 ? 'фотоальбом 2026' : 'фотоальбом · ещё'}
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 2 }}>
            <PosterHeadline fontSize={40}>ЖИВЫЕ КАДРЫ</PosterHeadline>
          </PosterReveal>

          <PosterReveal
            delay={0.1}
            exportMode={exportMode}
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 9,
            }}
          >
            {photos.map((p) => (
              <div
                key={p.id}
                style={{
                  background: '#FFFDF7',
                  color: '#120B29',
                  border: '1.5px solid #120B29',
                  borderRadius: 14,
                  overflow: 'hidden',
                  boxShadow: '0 8px 18px rgba(0,0,0,0.18)',
                }}
              >
                <img
                  src={p.url}
                  alt={p.dateLabel}
                  style={{ width: '100%', height: 112, objectFit: 'cover', display: 'block' }}
                />
                <div style={{ padding: '6px 8px', fontSize: 11, fontWeight: 700, lineHeight: 1.22 }}>
                  <div>{p.authorName} · {p.dateLabel}</div>
                  {p.reason && (
                    <div style={{ color: '#4C4663', fontSize: 10, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.reason}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              отобраны по вашим реакциям, смеху и подписям прямо в чате.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'favorite-emojis': {
      const top1 = data.topEmojis[0]?.emoji || '❤️';
      return (
        <LuminousPosterShell
          theme="plum"
          tag="язык эмоций"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={50}>ЭМОДЗИ ГОДА</PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}>
            <div style={{ fontSize: 82, lineHeight: 1 }}>{top1}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, opacity: 0.82, marginTop: 6 }}>
              {formatNumberRu(data.topEmojis[0]?.count || 0)} раз в сообщениях
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 7, marginTop: 14 }}>
              {data.topEmojis.slice(1, 7).map((e) => (
                <span
                  key={e.emoji}
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    borderRadius: 999,
                    padding: '5px 10px',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {e.emoji} {e.count}
                </span>
              ))}
            </div>
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {data.topReactions.length > 0
                ? `а главная быстрая реакция под сообщениями — ${data.topReactions
                    .slice(0, 3)
                    .map((r) => `${r.emoji} (${r.count})`)
                    .join(' · ')}.`
                : 'без смайлов половина интонаций просто не считалась бы.'}
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'dict-a':
    case 'dict-b': {
      const isA = slide.kind === 'dict-a';
      const participant = isA ? personA : personB;
      const theme = isA ? 'mint' : 'lime';

      return (
        <LuminousPosterShell
          theme={theme}
          tag={`словарь · ${participant.shortName.toLowerCase()}`}
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={52}>{participant.shortName.toUpperCase()}</PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, justifyContent: 'center' }}>
              {participant.topWords.slice(0, 9).map((w, i) => (
                <span
                  key={w.word}
                  style={{
                    background: i < 2 ? '#120B29' : '#FFFDF7',
                    color: i < 2 ? '#FFFFFF' : '#120B29',
                    border: '1.5px solid #120B29',
                    borderRadius: 999,
                    padding: i < 2 ? '8px 14px' : '6px 12px',
                    fontSize: i < 2 ? 15 : 13.5,
                    fontWeight: 800,
                    boxShadow: '0 4px 10px rgba(18,11,41,0.1)',
                  }}
                >
                  {w.word} · {w.count}
                </span>
              ))}
            </div>
            {participant.topAddresses.length > 0 && (
              <div style={{ textAlign: 'center', marginTop: 12, fontSize: 12.5, fontWeight: 700, opacity: 0.85 }}>
                чаще всего обращается: «{participant.topAddresses[0].term}» (
                {participant.topAddresses[0].count}×)
              </div>
            )}
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              в среднем {participant.avgWordsPerMsg.toFixed(1)} слова на сообщение. уникальный
              лексикон года.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'phrase-of-year': {
      const phrase = data.phraseOfTheYear;
      const hidden = config.privacyMode === 'no-quotes' || config.privacyMode === 'stats-only';
      const displayHeadline = hidden
        ? '«СЕКРЕТ»'
        : `«${(phrase?.phrase || data.topLaughStyle).toUpperCase()}»`;
      const headlineSize = displayHeadline.length > 14 ? 42 : displayHeadline.length > 9 ? 52 : 64;

      return (
        <LuminousPosterShell
          theme="tangerine"
          tag="исходящие"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={headlineSize}>{displayHeadline}</PosterHeadline>
          </PosterReveal>

          <ChromeSculpture shape="quotes" theme="tangerine" size={166} exportMode={exportMode} />

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {hidden
                ? 'главная фраза скрыта режимом приватности. статистика использования сохранена.'
                : phrase
                  ? `фраза года. ${phrase.count} раз за год (${phrase.daysUsed} дн.). одно выражение уже стало вашим личным кодом.`
                  : `главный смех года — «${data.topLaughStyle}». звучало чаще любого другого пароля.`}
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'meme-and-typos': {
      const idx = slide.itemIndex || 0;
      const typoMoments = data.curatedMoments.filter(
        (m) => m.approved && (m.category === 'typo' || m.category === 'inside_joke' || m.category === 'meme')
      );
      const featured = typoMoments[idx] || typoMoments[0];
      const hidden = config.privacyMode === 'no-quotes' || config.privacyMode === 'stats-only';
      const titleWord =
        !hidden && featured?.category === 'typo' && featured.lines[1]?.text.startsWith('*')
          ? featured.lines[1].text.toUpperCase()
          : !hidden && idx === 0 && data.mainMemeOfTheYear
            ? data.mainMemeOfTheYear.title.toUpperCase()
            : 'ОПЕЧАТКА';

      return (
        <LuminousPosterShell
          theme={idx % 2 === 0 ? 'lime' : 'mint'}
          tag={featured?.category === 'typo' ? 'опечатка года' : 'мем года'}
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={titleWord.length > 14 ? 40 : titleWord.length > 9 ? 50 : 62}>
              {titleWord}
            </PosterHeadline>
          </PosterReveal>

          {featured && !hidden ? (
            <div style={{ position: 'relative', zIndex: 2 }}>
              <div style={{ marginBottom: 8 }}>
                <ChromeSculpture shape="asterisk" theme={idx % 2 === 0 ? 'lime' : 'mint'} size={108} exportMode={exportMode} />
              </div>
              <div style={{ display: 'grid', gap: 6 }}>
                {featured.lines.slice(0, 2).map((line) => (
                  <QuotePosterCard
                    key={line.messageId}
                    line={line}
                    privacyMode={config.privacyMode}
                    dark={false}
                  />
                ))}
              </div>
            </div>
          ) : (
            <ChromeSculpture shape="asterisk" theme={idx % 2 === 0 ? 'lime' : 'mint'} size={170} exportMode={exportMode} />
          )}

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {hidden
                ? 'цитаты скрыты настройками приватности.'
                : featured
                  ? `${featured.dateLabel.toLowerCase()}. ${featured.subtitle.toLowerCase()}.`
                  : maskQuoteForPrivacy(data.mainMemeOfTheYear?.explanation || 'ваши внутренние мемы бесценны.', config.privacyMode)}
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    default:
      return null;
  }
}
