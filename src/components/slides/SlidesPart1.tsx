import { useState } from 'react';
import type { ChatAnalyticsResult, StorySlideDescriptor } from '../../types/wrapped';
import {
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

export interface SlideRenderProps {
  slide: StorySlideDescriptor;
  data: ChatAnalyticsResult;
  slideNumber?: number;
  totalSlides?: number;
  exportMode?: boolean;
}

function QuizSlide({
  data,
  slideNumber,
  totalSlides,
  exportMode,
}: SlideRenderProps) {
  const { personA, personB } = data;
  const starterWinner =
    personA.conversationStarts >= personB.conversationStarts ? 'A' : 'B';
  const audioTotalA = personA.voiceCount + personA.videoCircleCount;
  const audioTotalB = personB.voiceCount + personB.videoCircleCount;
  const audioWinner = audioTotalA >= audioTotalB ? 'A' : 'B';

  const [pick1, setPick1] = useState<'A' | 'B' | null>(exportMode ? starterWinner : null);
  const [pick2, setPick2] = useState<'A' | 'B' | null>(exportMode ? audioWinner : null);

  const renderQuestion = (
    title: string,
    winner: 'A' | 'B',
    pick: 'A' | 'B' | null,
    onPick: (v: 'A' | 'B') => void,
    statA: string,
    statB: string
  ) => (
    <div
      data-no-tap
      style={{
        background: '#FFFDF7',
        color: '#120B29',
        border: '1.5px solid #120B29',
        borderRadius: 18,
        padding: '13px 14px',
        boxShadow: '0 10px 24px rgba(0,0,0,0.22)',
      }}
    >
      <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 9, lineHeight: 1.3 }}>
        {title}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {(['A', 'B'] as const).map((side) => {
          const name = side === 'A' ? personA.shortName : personB.shortName;
          const stat = side === 'A' ? statA : statB;
          const revealed = pick !== null;
          const isWinner = side === winner;
          const isSelected = pick === side;
          return (
            <button
              key={side}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPick(side);
              }}
              style={{
                background: revealed
                  ? isWinner
                    ? '#CCFF00'
                    : isSelected
                      ? '#FF3B30'
                      : '#ECE8DF'
                  : '#120B29',
                color: revealed
                  ? isWinner
                    ? '#120B29'
                    : isSelected
                      ? '#FFFFFF'
                      : '#120B29'
                  : '#FFFFFF',
                border: '1.5px solid #120B29',
                borderRadius: 12,
                padding: '10px 8px',
                cursor: 'pointer',
                fontWeight: 800,
                fontSize: 13.5,
                textAlign: 'center',
              }}
            >
              <div>{name}</div>
              {revealed && (
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    marginTop: 2,
                    opacity: isWinner ? 0.95 : 0.78,
                  }}
                >
                  {stat} {isWinner ? '✓' : ''}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <LuminousPosterShell
      theme="cobalt"
      tag="проверь интуицию"
      slideNumber={slideNumber}
      totalSlides={totalSlides}
    >
      <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 6 }}>
        <PosterHeadline fontSize={44}>КТО ИЗ ВАС</PosterHeadline>
      </PosterReveal>

      <PosterReveal
        delay={0.1}
        exportMode={exportMode}
        style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 11 }}
      >
        {renderQuestion(
          '1. кто чаще начинал диалог после долгой паузы?',
          starterWinner,
          pick1,
          setPick1,
          `${personA.conversationStarts}×`,
          `${personB.conversationStarts}×`
        )}
        {renderQuestion(
          '2. кто записал больше голосовых и кружочков?',
          audioWinner,
          pick2,
          setPick2,
          `${audioTotalA}`,
          `${audioTotalB}`
        )}
      </PosterReveal>

      <PosterReveal delay={0.2} exportMode={exportMode}>
        <PosterPunchline>
          {pick1 && pick2
            ? 'ответы открыты — листай дальше за фактами.'
            : 'нажми на имя перед тем, как открыть статистику.'}
        </PosterPunchline>
      </PosterReveal>
    </LuminousPosterShell>
  );
}

export function renderSlidePart1({
  slide,
  data,
  slideNumber,
  totalSlides,
  exportMode = false,
}: SlideRenderProps) {
  const { personA, personB, config } = data;

  switch (slide.kind) {
    case 'cover':
      return (
        <LuminousPosterShell
          theme="lime"
          tag="итоги 2026"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 6 }}>
            <PosterHeadline fontSize={58}>WRAPPED</PosterHeadline>
            <div
              style={{
                fontFamily: 'var(--font-poster)',
                fontSize: 28,
                fontWeight: 700,
                textAlign: 'center',
                letterSpacing: '-0.01em',
                marginTop: 2,
              }}
            >
              {personA.shortName.toUpperCase()} × {personB.shortName.toUpperCase()}
            </div>
          </PosterReveal>

          <ChromeSculpture shape="flower" theme="lime" size={172} exportMode={exportMode} />

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {formatNumberRu(data.totalMessages)} сообщений и {data.activeDaysCount} дней на
              связи. итоги по {data.periodEndLabel.toLowerCase()}.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );

    case 'one-number':
      return (
        <LuminousPosterShell
          theme="violet"
          tag="в одном числе"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 6 }}>
            <PosterHeadline fontSize={78}>
              <AnimatedNumber value={data.activeDaysCount} exportMode={exportMode} />
            </PosterHeadline>
          </PosterReveal>

          <ChromeSculpture shape="bolt" theme="violet" size={166} exportMode={exportMode} />

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {pluralizeRu(data.activeDaysCount, 'день', 'дня', 'дней')} переписки из{' '}
              {data.totalDaysInPeriod}. ваша максимальная серия — {data.longestStreak.days}{' '}
              {pluralizeRu(data.longestStreak.days, 'день', 'дня', 'дней')} подряд.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );

    case 'year-heatmap': {
      const vals = data.heatmapValues;
      const maxDayVal = Math.max(1, ...vals);
      const weeks = Math.ceil(vals.length / 7);
      return (
        <LuminousPosterShell
          theme="obsidian"
          tag="календарь 365"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={42}>КАЖДЫЙ ДЕНЬ</PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: 18,
                padding: '12px 10px',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))`,
                  gap: 1.5,
                }}
              >
                {Array.from({ length: weeks }).map((_, w) => (
                  <div key={w} style={{ display: 'grid', gridTemplateRows: 'repeat(7, 1fr)', gap: 1.5 }}>
                    {Array.from({ length: 7 }).map((__, d) => {
                      const idx = w * 7 + d;
                      const c = vals[idx] || 0;
                      const ratio = c / maxDayVal;
                      const bg =
                        c === 0
                          ? 'rgba(255,255,255,0.07)'
                          : ratio > 0.68
                            ? '#CCFF00'
                            : ratio > 0.35
                              ? '#52F7D8'
                              : ratio > 0.14
                                ? '#8B6EFF'
                                : 'rgba(139,110,255,0.45)';
                      return (
                        <div
                          key={d}
                          style={{
                            width: '100%',
                            aspectRatio: '1',
                            borderRadius: 1.5,
                            background: bg,
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
              <div
                style={{
                  marginTop: 10,
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10.5,
                  opacity: 0.72,
                }}
              >
                <span>янв</span>
                <span>апр</span>
                <span>июл</span>
                <span>окт</span>
                <span>дек</span>
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {data.longestStreak.days} дн. без паузы ({data.longestStreak.startDateLabel} —{' '}
              {data.longestStreak.endDateLabel}). даже один «ок» продлевает рекорд.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'quiz-guess':
      return (
        <QuizSlide
          slide={slide}
          data={data}
          slideNumber={slideNumber}
          totalSlides={totalSlides}
          exportMode={exportMode}
        />
      );

    case 'total-messages':
      return (
        <LuminousPosterShell
          theme="tangerine"
          tag="сообщения"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 6 }}>
            <PosterHeadline fontSize={72}>
              <AnimatedNumber value={data.totalMessages} exportMode={exportMode} />
            </PosterHeadline>
          </PosterReveal>

          <ChromeSculpture shape="bubble" theme="tangerine" size={168} exportMode={exportMode} />

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              сообщений за год. в среднем ~
              {Math.max(1, Math.round(data.totalMessages / Math.max(1, data.activeDaysCount)))}{' '}
              реплик каждый активный день.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );

    case 'who-talks-more': {
      const winner =
        personA.messageCount >= personB.messageCount ? personA : personB;
      return (
        <LuminousPosterShell
          theme="mint"
          tag="баланс голосов"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={50}>{winner.shortName.toUpperCase()}</PosterHeadline>
            <div
              style={{
                textAlign: 'center',
                fontFamily: 'var(--font-sans)',
                fontSize: 13,
                fontWeight: 700,
                opacity: 0.78,
                marginTop: 4,
              }}
            >
              держит главный микрофон ({winner.percentage.toFixed(1)}%)
            </div>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 12 }}>
            {[personA, personB].map((p, idx) => (
              <div
                key={p.id}
                style={{
                  background: '#FFFDF7',
                  color: '#120B29',
                  border: '1.5px solid #120B29',
                  borderRadius: 18,
                  padding: '14px 15px',
                  boxShadow: '0 8px 18px rgba(18,11,41,0.12)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                  <span style={{ fontWeight: 800, fontSize: 16.5 }}>{p.shortName}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: 15 }}>
                    {p.percentage.toFixed(1)}% · {formatNumberRu(p.messageCount)}
                  </span>
                </div>
                <div style={{ height: 10, borderRadius: 999, background: '#E5E1D8', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.max(4, p.percentage)}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: idx === 0 ? '#120B29' : '#1032CE',
                    }}
                  />
                </div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {Math.abs(personA.percentage - personB.percentage) < 8
                ? 'редкий баланс: вы оба держите одинаковый темп.'
                : `один задаёт поток, второй точными репликами держит баланс.`}
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'words-written': {
      const booksCount = Math.max(0.1, data.totalWords / 65000).toFixed(1);
      const hidden =
        config.privacyMode === 'no-quotes' || config.privacyMode === 'stats-only';
      const lm = data.longestMessage;
      const safeExcerpt = lm ? maskQuoteForPrivacy(lm.excerpt, config.privacyMode) : '';

      return (
        <LuminousPosterShell
          theme="cobalt"
          tag="сила слова"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={68}>
              <AnimatedNumber value={data.totalWords} exportMode={exportMode} />
            </PosterHeadline>
            <div style={{ textAlign: 'center', fontSize: 13.5, fontWeight: 700, opacity: 0.9, marginTop: 4 }}>
              написанных слов за весь год
            </div>
          </PosterReveal>

          {lm && !hidden ? (
            <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
              <QuotePosterCard
                line={{
                  messageId: 0,
                  authorId: lm.authorId,
                  authorName: `${lm.authorName} · самый длинный текст`,
                  text:
                    safeExcerpt.slice(0, 155) +
                    (safeExcerpt.length > 155 ? '…' : ''),
                  dateLabel: lm.dateLabel,
                  timeLabel: `${formatNumberRu(lm.wordCount)} сл.`,
                }}
                privacyMode={config.privacyMode}
                dark={false}
              />
            </PosterReveal>
          ) : (
            <ChromeSculpture shape="quotes" theme="cobalt" size={166} exportMode={exportMode} />
          )}

          <PosterReveal delay={0.2} exportMode={exportMode}>
            <PosterPunchline>
              по объёму это ~{booksCount} книги, написанной вами двоими.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'burst-and-tempo': {
      const burstLeader =
        personA.burstCount >= personB.burstCount ? personA : personB;
      return (
        <LuminousPosterShell
          theme="lime"
          tag="лесенка сообщений"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 6 }}>
            <PosterHeadline fontSize={68}>
              {Math.max(personA.maxBurstLength, personB.maxBurstLength)}×
            </PosterHeadline>
          </PosterReveal>

          <ChromeSculpture shape="asterisk" theme="lime" size={158} exportMode={exportMode} />

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              подряд за одну минуту у {burstLeader.shortName}. всего {personA.burstCount + personB.burstCount}{' '}
              серий-лесенок — вместо одного абзаца сразу пять сообщений.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'rhythm-clock': {
      const maxHour = Math.max(1, ...data.hourlyCounts.map((h) => h.total));
      return (
        <LuminousPosterShell
          theme="obsidian"
          tag="ритм 24/7"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={54}>
              {String(data.peakHour).padStart(2, '0')}:00
            </PosterHeadline>
            <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 700, opacity: 0.78, marginTop: 3 }}>
              {data.timeArchetype.title}
            </div>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: 18,
                padding: '14px 12px 10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 112 }}>
                {data.hourlyCounts.map((h) => {
                  const pct = Math.max(8, Math.round((h.total / maxHour) * 100));
                  const isPeak = h.hour === data.peakHour;
                  return (
                    <div
                      key={h.hour}
                      style={{
                        flex: 1,
                        height: `${pct}%`,
                        background: isPeak ? '#CCFF00' : 'rgba(82,247,216,0.55)',
                        borderRadius: '3px 3px 0 0',
                      }}
                    />
                  );
                })}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 7,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  opacity: 0.72,
                }}
              >
                <span>00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:00</span>
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              главный день недели — {data.weekdayVsWeekend.busiestWeekdayLabel.toLowerCase()}. в
              пиковый час прилетело {formatNumberRu(data.peakHourCount)} сообщений.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'peak-month': {
      const maxM = Math.max(1, ...data.monthlyCounts.map((m) => m.total));
      return (
        <LuminousPosterShell
          theme="tangerine"
          tag="самый громкий месяц"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={data.peakMonth.label.length > 7 ? 48 : 58}>
              {data.peakMonth.label.toUpperCase()}
            </PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                background: '#FFFDF7',
                color: '#120B29',
                border: '1.5px solid #120B29',
                borderRadius: 18,
                padding: '14px 10px 10px',
                boxShadow: '0 8px 20px rgba(18,11,41,0.14)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 116 }}>
                {data.monthlyCounts.map((m) => {
                  const pct = Math.max(10, Math.round((m.total / maxM) * 100));
                  const isPeak = m.monthKey === data.peakMonth.monthKey;
                  return (
                    <div
                      key={m.monthKey}
                      style={{
                        flex: 1,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <div
                        style={{
                          width: '100%',
                          height: `${pct}%`,
                          borderRadius: '4px 4px 2px 2px',
                          background: isPeak ? '#140B29' : 'rgba(20,11,41,0.28)',
                        }}
                      />
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 8.5,
                          fontWeight: isPeak ? 800 : 600,
                          opacity: isPeak ? 1 : 0.72,
                        }}
                      >
                        {m.shortLabel.slice(0, 3)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {formatNumberRu(data.peakMonth.count)} сообщений за месяц — это {data.peakMonth.sharePercent}%
              всего года в одном месяце.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'peak-day': {
      const peakPhoto =
        data.liveMedia?.enabled &&
        config.privacyMode !== 'no-quotes' &&
        config.privacyMode !== 'stats-only'
          ? data.liveMedia.photos.find((p) => p.selected !== false && p.dateKey === data.peakDay.dateKey) ||
            data.liveMedia.photos.find((p) => p.selected !== false && p.isHero)
          : undefined;

      return (
        <LuminousPosterShell
          theme="lime"
          tag="безумный день"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={62}>
              {data.peakDay.total}
            </PosterHeadline>
            <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 15, marginTop: 2 }}>
              {data.peakDay.dateLabel.toLowerCase()}
            </div>
          </PosterReveal>

          {peakPhoto ? (
            <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'center' }}>
              <div
                style={{
                  width: 174,
                  height: 174,
                  borderRadius: 22,
                  overflow: 'hidden',
                  border: '2px solid #140B29',
                  boxShadow: '0 14px 28px rgba(20,11,41,0.22)',
                }}
              >
                <img
                  src={peakPhoto.url}
                  alt={data.peakDay.dateLabel}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </div>
            </PosterReveal>
          ) : data.peakDay.highlightQuote &&
            config.privacyMode !== 'no-quotes' &&
            config.privacyMode !== 'stats-only' ? (
            <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
              <QuotePosterCard line={data.peakDay.highlightQuote} privacyMode={config.privacyMode} dark={false} />
            </PosterReveal>
          ) : (
            <ChromeSculpture shape="crown" theme="lime" size={160} exportMode={exportMode} />
          )}

          <PosterReveal delay={0.2} exportMode={exportMode}>
            <PosterPunchline>
              сообщений за одни сутки: {personA.shortName} ({data.peakDay.personA}) ×{' '}
              {personB.shortName} ({data.peakDay.personB}). день, когда чат кипел.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    default:
      return null;
  }
}
