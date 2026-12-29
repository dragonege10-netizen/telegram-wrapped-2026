import { formatNumberRu, pluralizeRu } from '../../utils/formatters';
import {
  ChromeSculpture,
  LuminousPosterShell,
  PosterHeadline,
  PosterPunchline,
  PosterReveal,
  QuotePosterCard,
  type PosterTheme,
} from './PosterPrimitives';
import type { SlideRenderProps } from './SlidesPart1';

export function renderSlidePart3({
  slide,
  data,
  slideNumber,
  totalSlides,
  exportMode = false,
}: SlideRenderProps) {
  const { personA, personB, config } = data;

  switch (slide.kind) {
    case 'funny-dialogues': {
      const idx = slide.itemIndex || 0;
      const funny = data.curatedMoments.filter(
        (m) => m.approved && (m.category === 'dialogue' || m.category === 'unexpected')
      );
      const scene = funny[idx] || funny[0];
      const themes: PosterTheme[] = ['lime', 'mint', 'tangerine'];
      const theme = themes[idx % themes.length];
      const hidden = config.privacyMode === 'no-quotes' || config.privacyMode === 'stats-only';

      return (
        <LuminousPosterShell
          theme={theme}
          tag={`смех · ${data.totalLaughterMessages}×`}
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 2 }}>
            <PosterHeadline fontSize={44}>
              {scene ? scene.dateLabel.toUpperCase() : 'ЗОЛОТОЙ СМЕХ'}
            </PosterHeadline>
          </PosterReveal>

          {scene && !hidden ? (
            <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 7 }}>
              {scene.lines.slice(0, 3).map((line) => (
                <QuotePosterCard
                  key={line.messageId}
                  line={line}
                  privacyMode={config.privacyMode}
                  dark={false}
                />
              ))}
            </PosterReveal>
          ) : (
            <ChromeSculpture shape="asterisk" theme={theme} size={156} exportMode={exportMode} />
          )}

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {scene
                ? `${scene.subtitle.toLowerCase()}. ${scene.contextNote.toLowerCase()}.`
                : `смех занимал ${data.laughterSharePercent}% переписки.`}
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'warm-moments': {
      const idx = slide.itemIndex || 0;
      const warmList = data.curatedMoments.filter(
        (m) => m.approved && m.category === 'warm'
      );
      const featured = warmList[idx] || warmList[0];
      const heartReactions =
        data.topReactions.find((r) => ['❤️', '❤', '🥰', '🩷', '🔥'].includes(r.emoji))?.count || 0;
      const showLoveConfessions =
        data.totalLoveMessages > 0 && data.resolvedRelationshipMode !== 'work';
      const hidden = config.privacyMode === 'no-quotes' || config.privacyMode === 'stats-only';

      return (
        <LuminousPosterShell
          theme="plum"
          tag="тёплые моменты"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 2 }}>
            {showLoveConfessions ? (
              <>
                <PosterHeadline fontSize={54}>
                  {formatNumberRu(data.totalLoveMessages)}{' '}
                  {pluralizeRu(data.totalLoveMessages, 'ПРИЗНАНИЕ', 'ПРИЗНАНИЯ', 'ПРИЗНАНИЙ')}
                </PosterHeadline>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: 8,
                    marginTop: 7,
                    flexWrap: 'wrap',
                  }}
                >
                  <span
                    style={{
                      background: 'rgba(255,43,142,0.22)',
                      border: '1px solid rgba(255,156,224,0.45)',
                      borderRadius: 999,
                      padding: '3px 10px',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    {personA.shortName}: {personA.loveCount} ❤️
                  </span>
                  <span
                    style={{
                      background: 'rgba(255,43,142,0.22)',
                      border: '1px solid rgba(255,156,224,0.45)',
                      borderRadius: 999,
                      padding: '3px 10px',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    {personB.shortName}: {personB.loveCount} ❤️
                  </span>
                </div>
              </>
            ) : (
              <PosterHeadline fontSize={44}>ПОДДЕРЖКА ГОДА</PosterHeadline>
            )}
          </PosterReveal>

          {featured && !hidden ? (
            <div style={{ position: 'relative', zIndex: 2 }}>
              <div style={{ marginBottom: 8 }}>
                <ChromeSculpture shape="heart" theme="plum" size={102} exportMode={exportMode} />
              </div>
              <div style={{ display: 'grid', gap: 7 }}>
                {featured.lines.slice(0, 2).map((line) => (
                  <QuotePosterCard
                    key={line.messageId}
                    line={line}
                    privacyMode={config.privacyMode}
                    accent="#D90B6C"
                    dark={false}
                  />
                ))}
              </div>
            </div>
          ) : (
            <ChromeSculpture shape="heart" theme="plum" size={166} exportMode={exportMode} />
          )}

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {heartReactions > 0
                ? `реакций ❤️ поставлено ${formatNumberRu(heartReactions)} раз. слова, которые согрели этот год.`
                : 'моменты, ради которых хочется сохранять переписку целиком.'}
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'topics':
      return (
        <LuminousPosterShell
          theme="cobalt"
          tag="темы года"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 2 }}>
            <PosterHeadline fontSize={44}>О ЧЁМ ГОВОРИЛИ</PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 8 }}>
            {data.topics.slice(0, 5).map((t) => (
              <div
                key={t.id}
                style={{
                  background: '#FFFDF7',
                  color: '#120B29',
                  border: '1.5px solid #120B29',
                  borderRadius: 14,
                  padding: '9px 12px',
                  boxShadow: '0 6px 16px rgba(0,0,0,0.16)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800, marginBottom: 5 }}>
                  <span>{t.emoji} {t.label}</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{t.sharePercent}%</span>
                </div>
                <div style={{ height: 6, background: '#E5E1D8', borderRadius: 999, overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${Math.max(8, t.sharePercent * 2.2)}%`,
                      height: '100%',
                      background: '#1032CE',
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              главный сюжет года — {data.topics[0]?.label.toLowerCase() || 'личные истории'}.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );

    case 'contrasts':
      return (
        <LuminousPosterShell
          theme="tangerine"
          tag="контрасты стиля"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 2 }}>
            <PosterHeadline fontSize={44}>РАЗНЫЕ ВАЙБЫ</PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 9 }}>
            {data.contrasts.slice(0, 3).map((c) => (
              <div
                key={c.id}
                style={{
                  background: '#FFFDF7',
                  color: '#120B29',
                  border: '1.5px solid #120B29',
                  borderRadius: 16,
                  padding: '10px 13px',
                  boxShadow: '0 6px 16px rgba(18,11,41,0.14)',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 4 }}>{c.title}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#4C4663' }}>
                  <span>{c.personALabel}</span>
                  <span>{c.personBLabel}</span>
                </div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {data.contrasts[0]?.detail.toLowerCase() || 'разные привычки, один идеальный ритм.'}
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );

    case 'nominations': {
      const approvedNoms = data.nominations.filter((n) => n.approved);
      const pageIdx = slide.itemIndex || 0;
      const chunk = approvedNoms.slice(pageIdx * 4, pageIdx * 4 + 4);
      const theme: PosterTheme = pageIdx === 0 ? 'obsidian' : 'violet';

      return (
        <LuminousPosterShell
          theme={theme}
          tag={`премия 2026 · ${pageIdx + 1}`}
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 2 }}>
            <PosterHeadline fontSize={44}>НАГРАДЫ ГОДА</PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 8 }}>
            {chunk.map((n) => (
              <div
                key={n.id}
                style={{
                  background: '#FFFDF7',
                  color: '#120B29',
                  border: '1.5px solid #120B29',
                  borderRadius: 15,
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  boxShadow: '0 8px 18px rgba(0,0,0,0.22)',
                }}
              >
                <div style={{ fontSize: 22 }}>{n.badgeEmoji}</div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 13, lineHeight: 1.2 }}>{n.title}</div>
                  <div style={{ fontSize: 11.5, color: '#4C4663', marginTop: 2 }}>
                    <strong style={{ color: '#120B29' }}>{n.winnerName}</strong> · {n.evidenceStat}
                  </div>
                </div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              всё подтверждено цифрами из вашего диалога — никаких выдуманных титулов.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'fun-facts':
      return (
        <LuminousPosterShell
          theme="mint"
          tag="бонусные факты"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 2 }}>
            <PosterHeadline fontSize={44}>ДЕТАЛИ ГОДА</PosterHeadline>
          </PosterReveal>

          <PosterReveal delay={0.1} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 9 }}>
            {data.funFacts.slice(0, 3).map((f) => (
              <div
                key={f.id}
                style={{
                  background: '#FFFDF7',
                  color: '#120B29',
                  border: '1.5px solid #120B29',
                  borderRadius: 16,
                  padding: '10px 13px',
                  boxShadow: '0 6px 16px rgba(18,11,41,0.12)',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                  {f.emoji} {f.headline}
                </div>
                <div style={{ fontSize: 12.5, color: '#4C4663', marginTop: 3 }}>{f.detail}</div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              мелочи, из которых незаметно сложился ваш 2026.
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );

    case 'archetype-title': {
      const arch = data.archetypeTitle || {
        tag: 'ваше звание • 2026',
        title: 'ГЕНЕРАТОРЫ МЕМОВ',
        lines: [
          `${formatNumberRu(data.totalMessages)} сообщений за год`,
          `${data.longestStreak.days} дней серия подряд`,
          `${String(data.peakHour).padStart(2, '0')}:00 пик активности`,
        ],
      };

      return (
        <LuminousPosterShell
          theme="cobalt"
          tag={arch.tag}
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={arch.title.length > 16 ? 48 : 56}>
              {arch.title}
            </PosterHeadline>
          </PosterReveal>

          <ChromeSculpture shape="flower" theme="cobalt" size={172} exportMode={exportMode} />

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {arch.lines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    case 'finale':
      return (
        <LuminousPosterShell
          theme="plum"
          tag="финал • 2026"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 4 }}>
            <PosterHeadline fontSize={50}>
              {personA.shortName.toUpperCase()} × {personB.shortName.toUpperCase()}
            </PosterHeadline>
          </PosterReveal>

          <ChromeSculpture shape="crown" theme="plum" size={166} exportMode={exportMode} />

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              {data.resolvedRelationshipMode === 'work'
                ? 'классный рабочий год: все созвоны пережиты, задачи закрыты. дальше — ещё сильнее.'
                : 'спасибо за каждый ночной разговор, мем и голосовое. в 2027 повторим ещё громче.'}
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );

    case 'summary-poster': {
      const topEmojisLine =
        data.topEmojis
          .slice(0, 3)
          .map((e) => e.emoji)
          .join(' ') || '😂 ❤️ 🔥';
      const voiceLeader =
        personA.voiceCount + personA.videoCircleCount >=
        personB.voiceCount + personB.videoCircleCount
          ? personA
          : personB;

      return (
        <LuminousPosterShell
          theme="lime"
          tag="итоги года • 2026"
          slideNumber={slideNumber}
          totalSlides={totalSlides}
        >
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 2 }}>
            <PosterHeadline fontSize={44}>
              {personA.shortName.toUpperCase()} × {personB.shortName.toUpperCase()}
            </PosterHeadline>
            <div style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 10.5, opacity: 0.72, marginTop: 3 }}>
              {data.periodStartLabel} — {data.periodEndLabel}
            </div>
          </PosterReveal>

          <PosterReveal
            delay={0.1}
            exportMode={exportMode}
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
              background: '#FFFDF7',
              color: '#120B29',
              border: '1.5px solid #120B29',
              borderRadius: 18,
              padding: '14px 14px',
              boxShadow: '0 10px 22px rgba(18,11,41,0.14)',
            }}
          >
            <div>
              <div style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#4C4663', marginBottom: 6 }}>
                рекорды
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 800, lineHeight: 1.5 }}>
                <div>1. {formatNumberRu(data.activeDaysCount)} активн. дн.</div>
                <div>2. Серия {data.longestStreak.days} дн.</div>
                <div>3. Пик: {data.peakMonth.label}</div>
                <div>4. Смех: {formatNumberRu(data.totalLaughterMessages)}×</div>
                <div>5. Ночью: {formatNumberRu(data.nightTalks.totalNightMessages)}</div>
                {data.totalLoveMessages > 0 && (
                  <div>6. Люблю: {formatNumberRu(data.totalLoveMessages)}× ❤️</div>
                )}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#4C4663', marginBottom: 6 }}>
                вайб чата
              </div>
              <div style={{ fontSize: 12, fontWeight: 800, lineHeight: 1.5 }}>
                <div>
                  • {personA.percentage.toFixed(0)}% / {personB.percentage.toFixed(0)}%
                </div>
                <div>• Слов: {formatNumberRu(data.totalWords)}</div>
                <div>• Топ: {topEmojisLine}</div>
                {config.privacyMode !== 'no-quotes' &&
                  config.privacyMode !== 'stats-only' &&
                  data.phraseOfTheYear && (
                    <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      • «{data.phraseOfTheYear.phrase}»
                    </div>
                  )}
                <div>• 🎙️ {voiceLeader.shortName}</div>
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.18} exportMode={exportMode}>
            <PosterPunchline>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontFamily: 'var(--font-poster)', fontSize: 42, lineHeight: 0.9 }}>
                  {formatNumberRu(data.totalMessages)}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.75 }}>
                  сообщений за 2026
                </span>
              </div>
            </PosterPunchline>
          </PosterReveal>
        </LuminousPosterShell>
      );
    }

    default:
      return null;
  }
}
