import { useState } from 'react';
import type { ChatAnalyticsResult, StorySlideDescriptor } from '../../types/wrapped';
import {
  formatNumberRu,
  maskQuoteForPrivacy,
  pluralizeRu,
} from '../../utils/formatters';
import {
  AnimatedNumber,
  CornerTargetRings,
  EditorialSwirlBackdrop,
  FlutedWave,
  MarqueeBanner,
  OpArtCircles,
  PosterReveal,
  QuotePosterCard,
} from './PosterPrimitives';

export interface SlideRenderProps {
  slide: StorySlideDescriptor;
  data: ChatAnalyticsResult;
  exportMode?: boolean;
}

function QuizSlide({ data, exportMode, slide }: SlideRenderProps) {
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
        background: '#171722',
        border: '2px solid #0C0C0F',
        borderRadius: 18,
        padding: '13px 14px',
        boxShadow: '4px 4px 0 #00C4FF',
      }}
    >
      <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 10, lineHeight: 1.3 }}>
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
                      ? '#FF2E17'
                      : 'rgba(255,255,255,0.08)'
                  : 'rgba(255,255,255,0.1)',
                color: revealed && isWinner ? '#0C0C0F' : '#F3F0E8',
                border: revealed && isWinner ? '2px solid #0C0C0F' : '1.5px solid rgba(255,255,255,0.22)',
                borderRadius: 12,
                padding: '10px 8px',
                cursor: 'pointer',
                fontWeight: 800,
                fontSize: 13,
                textAlign: 'center',
              }}
            >
              <div>{name}</div>
              {revealed && (
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    marginTop: 3,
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
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: '#0F0F16',
        color: '#F3F0E8',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '58px 22px 64px',
        overflow: 'hidden',
      }}
    >
      <FlutedWave colors={['#00C4FF', '#1E3BFF', '#CCFF00']} height="22%" />

      <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
        <span
          style={{
            display: 'inline-block',
            background: '#0C0C0F',
            color: '#00C4FF',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: 999,
          }}
        >
          {slide.eyebrow}
        </span>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, lineHeight: 1.06, margin: '10px 0 0' }}>
          Угадайте перед открытием карт!
        </h2>
      </PosterReveal>

      <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 12 }}>
        {renderQuestion(
          '1. Кто чаще начинал диалог после долгой паузы?',
          starterWinner,
          pick1,
          setPick1,
          `${personA.conversationStarts}×`,
          `${personB.conversationStarts}×`
        )}
        {renderQuestion(
          '2. Кто отправил больше голосовых и кружочков?',
          audioWinner,
          pick2,
          setPick2,
          `${audioTotalA}`,
          `${audioTotalB}`
        )}
      </PosterReveal>

      <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ fontSize: 12, color: '#CCFF00', fontWeight: 700 }}>
          {pick1 && pick2
            ? 'Ответы раскрыты — листайте дальше за подробностями!'
            : 'Нажмите на имя в карточках, чтобы проверить себя 👆'}
        </div>
      </PosterReveal>
    </div>
  );
}

export function renderSlidePart1({ slide, data, exportMode = false }: SlideRenderProps) {
  const { personA, personB, config } = data;

  switch (slide.kind) {
    case 'cover':
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#F3F0E8',
            color: '#0C0C0F',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <OpArtCircles stroke="#111114" opacity={0.92} />

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: '#0C0C0F',
                color: '#CCFF00',
                padding: '6px 12px',
                borderRadius: 999,
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.08em',
              }}
            >
              TELEGRAM WRAPPED
            </div>
          </PosterReveal>

          {/* Giant red overlapping 2026 */}
          <PosterReveal
            delay={0.12}
            exportMode={exportMode}
            style={{ position: 'relative', zIndex: 2, textAlign: 'center', margin: 'auto 0' }}
          >
            <div
              style={{
                fontFamily: 'var(--font-brutal)',
                fontSize: 108,
                lineHeight: 0.82,
                letterSpacing: '-0.05em',
                color: '#FF2E17',
                textShadow: '0 8px 0 #0C0C0F',
                userSelect: 'none',
              }}
            >
              20
              <br />
              26
            </div>

            <div
              style={{
                marginTop: 18,
                display: 'inline-block',
                background: '#0C0C0F',
                color: '#F3F0E8',
                padding: '8px 16px',
                borderRadius: 12,
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: 17,
                boxShadow: '4px 4px 0 #FF2E17',
              }}
            >
              {personA.shortName} × {personB.shortName}
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                background: '#0C0C0F',
                color: '#F3F0E8',
                borderRadius: 16,
                padding: '10px 14px',
                fontSize: 12,
                lineHeight: 1.4,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span>
                {data.isPartialYear
                  ? `Итоги по ${data.periodEndLabel}`
                  : 'Полный год вместе'}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#CCFF00', fontWeight: 700 }}>
                {data.activeDaysCount} ДН.
              </span>
            </div>
          </PosterReveal>
        </div>
      );

    case 'one-number':
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#17171C',
            color: '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 66px',
            overflow: 'hidden',
          }}
        >
          <EditorialSwirlBackdrop lineColor="#F3F0E8" accentColor="#9B8CFF" opacity={0.44} />

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <span
              style={{
                display: 'inline-block',
                background: '#9B8CFF',
                color: '#0C0C0F',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: 999,
                letterSpacing: '0.06em',
              }}
            >
              {slide.eyebrow}
            </span>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                lineHeight: 1.15,
                margin: '10px 0 0',
              }}
            >
              Сколько дней подряд вы не расставались ни на сутки?
            </h2>
          </PosterReveal>

          <PosterReveal
            delay={0.14}
            exportMode={exportMode}
            style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}
          >
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 104,
                fontWeight: 900,
                lineHeight: 0.9,
                color: '#9B8CFF',
                WebkitTextStroke: '2px #F3F0E8',
                textShadow: '6px 6px 0 #0C0C0F',
                letterSpacing: '-0.04em',
              }}
            >
              <AnimatedNumber value={data.longestStreak.days} exportMode={exportMode} />
            </div>
            <div
              style={{
                display: 'inline-block',
                background: '#CCFF00',
                color: '#0C0C0F',
                fontFamily: 'var(--font-display)',
                fontSize: 18,
                fontWeight: 900,
                padding: '6px 14px',
                borderRadius: 10,
                marginTop: 10,
                transform: 'rotate(-1.8deg)',
                boxShadow: '4px 4px 0 #0C0C0F',
              }}
            >
              {pluralizeRu(data.longestStreak.days, 'день подряд', 'дня подряд', 'дней подряд')}
            </div>
            <div
              style={{
                marginTop: 12,
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                color: 'rgba(243,240,232,0.78)',
              }}
            >
              с {data.longestStreak.startDateLabel} по {data.longestStreak.endDateLabel}
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                background: '#0C0C0F',
                border: '1.5px solid rgba(255,255,255,0.16)',
                borderRadius: 16,
                padding: '12px 14px',
                fontSize: 13,
                lineHeight: 1.45,
              }}
            >
              А всего вы были на связи{' '}
              <strong style={{ color: '#CCFF00' }}>
                {data.activeDaysCount} из {data.totalDaysInPeriod}
              </strong>{' '}
              дней периода!
            </div>
          </PosterReveal>
        </div>
      );

    case 'year-heatmap': {
      const vals = data.heatmapValues || [];
      const maxDayVal = Math.max(...vals, 1);
      const cellColor = (v: number) => {
        if (v === 0) return 'rgba(255,255,255,0.08)';
        const ratio = v / maxDayVal;
        if (ratio > 0.65) return '#FF2E17';
        if (ratio > 0.35) return '#CCFF00';
        if (ratio > 0.14) return '#1EFF96';
        return 'rgba(30,255,150,0.42)';
      };
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#0D0D10',
            color: '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <PosterReveal exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#CCFF00' }}>
              {slide.eyebrow} · {data.heatmapYear}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, lineHeight: 1.06, margin: '8px 0 0' }}>
              Каждый день вашего года на одной карте
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode}>
            <div
              style={{
                background: '#16161D',
                border: '1.5px solid rgba(255,255,255,0.14)',
                borderRadius: 18,
                padding: '14px 12px',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(20, 1fr)',
                  gap: 3,
                }}
              >
                {vals.map((v, idx) => (
                  <div
                    key={idx}
                    style={{
                      aspectRatio: '1 / 1',
                      borderRadius: 2.5,
                      background: cellColor(v),
                    }}
                  />
                ))}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 10,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  color: 'rgba(243,240,232,0.65)',
                }}
              >
                <span>ЯНВ</span>
                <span>1 КВАДРАТ = 1 ДЕНЬ</span>
                <span>ДЕК</span>
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700 }}>
              <span>Активных дней: <strong style={{ color: '#CCFF00' }}>{data.activeDaysCount}</strong></span>
              <span>Пик: <strong style={{ color: '#FF2E17' }}>{formatNumberRu(data.peakDay.total)}/день</strong></span>
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'quiz-guess':
      return <QuizSlide slide={slide} data={data} exportMode={exportMode} />;

    case 'total-messages':
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#FFE600',
            color: '#0C0C0F',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <FlutedWave colors={['#1E3BFF', '#8B6EFF', '#FF2B8E']} height="36%" />

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <span
              style={{
                background: '#0C0C0F',
                color: '#FFE600',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 999,
              }}
            >
              {slide.eyebrow}
            </span>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
              За {data.periodStartLabel} — {data.periodEndLabel} вы отправили
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: data.totalMessages >= 100000 ? 52 : 64,
                fontWeight: 900,
                lineHeight: 0.95,
                letterSpacing: '-0.04em',
              }}
            >
              <AnimatedNumber value={data.totalMessages} exportMode={exportMode} />
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                fontWeight: 800,
                marginTop: 6,
              }}
            >
              {pluralizeRu(data.totalMessages, 'сообщение', 'сообщения', 'сообщений')}
            </div>
          </PosterReveal>

          <PosterReveal delay={0.2} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 10,
              }}
            >
              <div
                style={{
                  background: '#0C0C0F',
                  color: '#FFE600',
                  borderRadius: 16,
                  padding: '12px 14px',
                }}
              >
                <div style={{ fontSize: 11, opacity: 0.75 }}>В среднем в день</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>
                  ~{Math.round(data.totalMessages / Math.max(1, data.activeDaysCount))}
                </div>
              </div>
              <div
                style={{
                  background: '#F3F0E8',
                  color: '#0C0C0F',
                  border: '2px solid #0C0C0F',
                  borderRadius: 16,
                  padding: '12px 14px',
                }}
              >
                <div style={{ fontSize: 11, opacity: 0.75 }}>Медиа и стикеры</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800 }}>
                  {formatNumberRu(data.totalMediaCount)}
                </div>
              </div>
            </div>
          </PosterReveal>
        </div>
      );

    case 'who-talks-more': {
      const aWins = personA.messageCount >= personB.messageCount;
      const leader = aWins ? personA : personB;
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#0C0C0F',
            color: '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <PosterReveal exportMode={exportMode}>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                color: '#00C4FF',
                marginBottom: 6,
              }}
            >
              {slide.eyebrow}
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 26,
                lineHeight: 1.08,
                margin: 0,
              }}
            >
              Кто чаще нажимал «Отправить»?
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ display: 'grid', gap: 14 }}>
            {/* Person A bar */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 6,
                }}
              >
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18 }}>
                  {personA.shortName}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 16, color: '#00C4FF', fontWeight: 800 }}>
                  {personA.percentage}%
                </span>
              </div>
              <div
                style={{
                  height: 46,
                  borderRadius: 14,
                  background: 'rgba(255,255,255,0.08)',
                  overflow: 'hidden',
                  padding: 4,
                }}
              >
                <div
                  style={{
                    width: `${Math.max(12, personA.percentage)}%`,
                    height: '100%',
                    background: '#00C4FF',
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    paddingLeft: 12,
                    color: '#0C0C0F',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  {formatNumberRu(personA.messageCount)}
                </div>
              </div>
            </div>

            {/* Person B bar */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 6,
                }}
              >
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 18 }}>
                  {personB.shortName}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 16, color: '#FF2B8E', fontWeight: 800 }}>
                  {personB.percentage}%
                </span>
              </div>
              <div
                style={{
                  height: 46,
                  borderRadius: 14,
                  background: 'rgba(255,255,255,0.08)',
                  overflow: 'hidden',
                  padding: 4,
                }}
              >
                <div
                  style={{
                    width: `${Math.max(12, personB.percentage)}%`,
                    height: '100%',
                    background: '#FF2B8E',
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    paddingLeft: 12,
                    color: '#0C0C0F',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  {formatNumberRu(personB.messageCount)}
                </div>
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <div
              style={{
                background: '#CCFF00',
                color: '#0C0C0F',
                borderRadius: 16,
                padding: '12px 14px',
                fontSize: 13.5,
                fontWeight: 700,
                lineHeight: 1.4,
              }}
            >
              {Math.abs(personA.percentage - personB.percentage) <= 4
                ? 'Почти идеальный баланс 50/50 — вы держите диалог на равных!'
                : `${leader.shortName} впереди по количеству сообщений (${leader.percentage}%), но чат держится на ваших двоих.`}
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'words-written': {
      const lm = data.longestMessage;
      const pages = Math.max(1, Math.round(data.totalWords / 280));
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#F3F0E8',
            color: '#0C0C0F',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <div
            className="halftone-dots"
            style={{
              position: 'absolute',
              right: 0,
              top: 50,
              width: 140,
              height: 180,
              color: '#FF2E17',
              opacity: 0.28,
              pointerEvents: 'none',
            }}
          />

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 700,
                color: '#FF2E17',
                marginBottom: 8,
              }}
            >
              {slide.eyebrow}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 50,
                fontWeight: 900,
                lineHeight: 0.95,
                letterSpacing: '-0.04em',
              }}
            >
              <AnimatedNumber value={data.totalWords} exportMode={exportMode} />
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800, marginTop: 4 }}>
              слов за год — как книга на ~{formatNumberRu(pages)} стр.
            </div>
          </PosterReveal>

          {lm && (
            <PosterReveal delay={0.14} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
              <div
                style={{
                  background: '#0C0C0F',
                  color: '#F3F0E8',
                  borderRadius: 18,
                  padding: '14px 16px',
                  boxShadow: '6px 6px 0 #FF2E17',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11,
                    fontFamily: 'var(--font-mono)',
                    color: '#CCFF00',
                    marginBottom: 6,
                  }}
                >
                  <span>САМОЕ ДЛИННОЕ СООБЩЕНИЕ</span>
                  <span>{lm.wordCount} СЛ.</span>
                </div>
                <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 6 }}>
                  {lm.authorName} · {lm.dateLabel}
                </div>
                <div style={{ fontSize: 12.5, lineHeight: 1.4, opacity: 0.85 }}>
                  {maskQuoteForPrivacy(
                    lm.excerpt.length > 130 ? `${lm.excerpt.slice(0, 129)}…` : lm.excerpt,
                    config.privacyMode
                  )}
                </div>
              </div>
            </PosterReveal>
          )}

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ display: 'flex', gap: 10, fontSize: 12.5, fontWeight: 700 }}>
              <div
                style={{
                  flex: 1,
                  background: '#FFE600',
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '2px solid #0C0C0F',
                }}
              >
                {personA.shortName}: ~{personA.avgWordsPerMsg.toFixed(1)} сл./сообщ.
              </div>
              <div
                style={{
                  flex: 1,
                  background: '#00C4FF',
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '2px solid #0C0C0F',
                }}
              >
                {personB.shortName}: ~{personB.avgWordsPerMsg.toFixed(1)} сл./сообщ.
              </div>
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'burst-and-tempo': {
      const burstLeader = personA.burstCount >= personB.burstCount ? personA : personB;
      const maxRecord = Math.max(personA.maxBurstLength, personB.maxBurstLength);
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#0F172A',
            color: '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <PosterReveal exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#CCFF00' }}>
              {slide.eyebrow}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, lineHeight: 1.06, margin: '8px 0 0' }}>
              Мастер пулемётных очередей 🪜
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ display: 'grid', gap: 10 }}>
            <div
              style={{
                background: '#CCFF00',
                color: '#0C0C0F',
                borderRadius: 18,
                padding: '16px 18px',
                boxShadow: '5px 5px 0 #00C4FF',
              }}
            >
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 800 }}>
                ЛИДЕР ПО СЕРИЯМ (3+ ПОДРЯД ЗА МИНУТУ)
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 900, marginTop: 4 }}>
                {burstLeader.shortName}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4 }}>
                {formatNumberRu(burstLeader.burstCount)} очередей · рекорд {maxRecord} сообщ. подряд без перебивания!
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: '11px 12px' }}>
                <div style={{ fontSize: 11.5, opacity: 0.7 }}>{personA.shortName}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: '#00C4FF' }}>
                  {formatNumberRu(personA.burstCount)}
                </div>
                <div style={{ fontSize: 11, opacity: 0.65 }}>макс. {personA.maxBurstLength} подряд</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: '11px 12px' }}>
                <div style={{ fontSize: 11.5, opacity: 0.7 }}>{personB.shortName}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: '#FF2B8E' }}>
                  {formatNumberRu(personB.burstCount)}
                </div>
                <div style={{ fontSize: 11, opacity: 0.65 }}>макс. {personB.maxBurstLength} подряд</div>
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <div style={{ fontSize: 12.5, opacity: 0.8 }}>
              Будни vs Выходные: в среднем ~{data.weekdayVsWeekend.weekdayAvg}/день в будни и ~{data.weekdayVsWeekend.weekendAvg}/день в уикенд
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'rhythm-clock': {
      const maxHourVal = Math.max(...data.hourlyCounts.map((h) => h.total), 1);
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#090B10',
            color: '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <PosterReveal exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#1EFF96', marginBottom: 6 }}>
              {slide.eyebrow}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, lineHeight: 1.08, margin: 0 }}>
              {data.timeArchetype.title}
            </h2>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'rgba(243,240,232,0.72)' }}>
              {data.timeArchetype.description}
            </p>
          </PosterReveal>

          {/* 24-hour polar clock SVG */}
          <PosterReveal delay={0.12} exportMode={exportMode} style={{ display: 'flex', justifyContent: 'center' }}>
            <svg viewBox="0 0 260 260" style={{ width: 226, height: 226 }}>
              <circle cx="130" cy="130" r="108" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <circle cx="130" cy="130" r="78" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              {data.hourlyCounts.map((h) => {
                const angle = ((h.hour / 24) * 360 - 90) * (Math.PI / 180);
                const rInner = 58;
                const rLen = 10 + (h.total / maxHourVal) * 44;
                const x1 = 130 + Math.cos(angle) * rInner;
                const y1 = 130 + Math.sin(angle) * rInner;
                const x2 = 130 + Math.cos(angle) * (rInner + rLen);
                const y2 = 130 + Math.sin(angle) * (rInner + rLen);
                const isPeak = h.hour === data.peakHour;
                return (
                  <line
                    key={h.hour}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isPeak ? '#CCFF00' : '#1EFF96'}
                    strokeWidth={isPeak ? 5.5 : 3.8}
                    strokeLinecap="round"
                    opacity={isPeak ? 1 : 0.35 + (h.total / maxHourVal) * 0.65}
                  />
                );
              })}
              <circle cx="130" cy="130" r="50" fill="#090B10" />
              <text
                x="130"
                y="128"
                textAnchor="middle"
                fill="#F3F0E8"
                fontSize="21"
                fontWeight="800"
                fontFamily="Unbounded, sans-serif"
              >
                {String(data.peakHour).padStart(2, '0')}:00
              </text>
              <text
                x="130"
                y="147"
                textAnchor="middle"
                fill="#1EFF96"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                ПИК АКТИВНОСТИ
              </text>
              <text x="130" y="16" textAnchor="middle" fill="rgba(243,240,232,0.5)" fontSize="9">00</text>
              <text x="246" y="133" textAnchor="middle" fill="rgba(243,240,232,0.5)" fontSize="9">06</text>
              <text x="130" y="252" textAnchor="middle" fill="rgba(243,240,232,0.5)" fontSize="9">12</text>
              <text x="14" y="133" textAnchor="middle" fill="rgba(243,240,232,0.5)" fontSize="9">18</text>
            </svg>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <div
              style={{
                background: 'rgba(30,255,150,0.1)',
                border: '1px solid rgba(30,255,150,0.35)',
                borderRadius: 14,
                padding: '10px 14px',
                fontSize: 12.5,
                display: 'flex',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span>Любимый день: в {data.weekdayVsWeekend.busiestWeekdayLabel}</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: '#1EFF96', fontWeight: 700 }}>
                {formatNumberRu(data.peakHourCount)}/час
              </span>
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'peak-month': {
      const maxM = Math.max(...data.monthlyCounts.map((m) => m.total), 1);
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#FF2E17',
            color: '#0C0C0F',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <PosterReveal exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: '#FFE600' }}>
              {slide.eyebrow}
            </div>
            <div
              style={{
                fontFamily: 'var(--font-brutal)',
                fontSize: 44,
                lineHeight: 0.96,
                color: '#CCFF00',
                textShadow: '4px 4px 0 #0C0C0F',
                marginTop: 8,
                textTransform: 'uppercase',
              }}
            >
              {data.peakMonth.label}
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, marginTop: 6, color: '#F3F0E8' }}>
              {formatNumberRu(data.peakMonth.count)} сообщений · {data.peakMonth.sharePercent}% всего года
            </div>
          </PosterReveal>

          {/* 12-month skyline */}
          <PosterReveal delay={0.14} exportMode={exportMode}>
            <div
              style={{
                background: '#0C0C0F',
                borderRadius: 20,
                padding: '18px 12px 14px',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 5,
                height: 220,
              }}
            >
              {data.monthlyCounts.map((m) => {
                const isPeak = m.monthKey === data.peakMonth.monthKey;
                const pct = Math.max(8, Math.round((m.total / maxM) * 145));
                return (
                  <div
                    key={m.monthKey}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: pct,
                        borderRadius: 6,
                        background: isPeak ? '#CCFF00' : 'rgba(243,240,232,0.3)',
                      }}
                    />
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 8.5,
                        color: isPeak ? '#CCFF00' : 'rgba(243,240,232,0.6)',
                        fontWeight: isPeak ? 800 : 500,
                      }}
                    >
                      {m.shortLabel.slice(0, 1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <MarqueeBanner
              text={`ПИК В ${data.peakMonth.label.toUpperCase()} · ${formatNumberRu(data.peakMonth.count)} СООБЩЕНИЙ`}
              bg="#0C0C0F"
              fg="#CCFF00"
              exportMode={exportMode}
            />
          </PosterReveal>
        </div>
      );
    }

    case 'peak-day': {
      const showMedia =
        Boolean(data.liveMedia?.enabled) &&
        config.privacyMode !== 'no-quotes' &&
        config.privacyMode !== 'stats-only';
      // Only show a photo on Peak Day if an approved photo actually came from that exact day
      const peakPhoto = showMedia
        ? data.liveMedia?.photos.find(
            (p) => p.selected !== false && p.dateKey === data.peakDay.dateKey
          )
        : undefined;

      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#0D0D12',
            color: '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <CornerTargetRings ringColor="rgba(255,46,23,0.34)" strokeWidth={10} />

          {peakPhoto && (
            <div
              style={{
                position: 'absolute',
                right: 18,
                top: 66,
                width: 94,
                background: '#F3F0E8',
                padding: '4px 4px 14px',
                borderRadius: 7,
                transform: 'rotate(5deg)',
                border: '2px solid #0C0C0F',
                boxShadow: '4px 6px 0 #CCFF00',
                zIndex: 2,
              }}
            >
              <img
                src={peakPhoto.url}
                alt={peakPhoto.dateLabel}
                style={{
                  width: '100%',
                  height: 78,
                  objectFit: 'cover',
                  borderRadius: 3,
                  display: 'block',
                }}
              />
            </div>
          )}

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <span
              style={{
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
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 28,
                lineHeight: 1.04,
                margin: '12px 0 0',
                color: '#CCFF00',
                maxWidth: peakPhoto ? '68%' : '100%',
              }}
            >
              {data.peakDay.dateLabel}
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                fontFamily: 'var(--font-brutal)',
                fontSize: 72,
                lineHeight: 0.9,
                color: '#F3F0E8',
              }}
            >
              <AnimatedNumber value={data.peakDay.total} exportMode={exportMode} />
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 6, color: '#00C4FF' }}>
              сообщений за одни сутки!
            </div>
            <div style={{ fontSize: 13, marginTop: 6, opacity: 0.75 }}>
              {personA.shortName}: {formatNumberRu(data.peakDay.personA)} · {personB.shortName}:{' '}
              {formatNumberRu(data.peakDay.personB)}
            </div>
          </PosterReveal>

          <PosterReveal delay={0.2} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            {data.peakDay.highlightQuote ? (
              <QuotePosterCard
                line={data.peakDay.highlightQuote}
                privacyMode={config.privacyMode}
                accent="#CCFF00"
                dark
              />
            ) : (
              <div style={{ fontSize: 13, opacity: 0.7 }}>
                В этот день телефон практически не остывал от уведомлений.
              </div>
            )}
          </PosterReveal>
        </div>
      );
    }

    default:
      return null;
  }
}
