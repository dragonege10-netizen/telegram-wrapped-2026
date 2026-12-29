import {
  formatNumberRu,
  pluralizeRu,
} from '../../utils/formatters';
import {
  AnimatedNumber,
  CornerTargetRings,
  EditorialSwirlBackdrop,
  FlutedWave,
  MarqueeBanner,
  PosterReveal,
  QuotePosterCard,
} from './PosterPrimitives';
import type { SlideRenderProps } from './SlidesPart1';

export function renderSlidePart3({ slide, data, exportMode = false }: SlideRenderProps) {
  const { personA, personB, config } = data;
  const approvedMoments = data.curatedMoments.filter((m) => m.approved);
  const approvedNominations = data.nominations.filter((n) => n.approved);

  switch (slide.kind) {
    case 'funny-dialogues': {
      const idx = slide.itemIndex || 0;
      const funnyPool = approvedMoments.filter(
        (m) => m.category === 'dialogue' || m.category === 'unexpected'
      );
      const funny = funnyPool[idx] || funnyPool[0];
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: slide.themeBg || '#CCFF00',
            color: slide.themeFg || '#0C0C0F',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <PosterReveal exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 800 }}>
              {slide.eyebrow} · {formatNumberRu(data.totalLaughterMessages)} СМЕШНЫХ СООБЩЕНИЙ
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, lineHeight: 1.05, margin: '6px 0 0' }}>
              {funny?.title || 'Ваш фирменный стиль смеха — «' + data.topLaughStyle + '»'}
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ display: 'grid', gap: 8 }}>
            {funny ? (
              funny.lines.slice(0, 3).map((line, i) => (
                <QuotePosterCard
                  key={`${line.messageId}-${i}`}
                  line={line}
                  privacyMode={config.privacyMode}
                  accent={slide.accent || '#CCFF00'}
                  dark
                />
              ))
            ) : (
              <div
                style={{
                  background: '#0C0C0F',
                  color: '#CCFF00',
                  borderRadius: 18,
                  padding: 18,
                  fontFamily: 'var(--font-display)',
                  fontSize: 20,
                }}
              >
                Вы смеялись вместе {formatNumberRu(data.totalLaughterMessages)} раз — это{' '}
                {data.laughterSharePercent}% переписки!
              </div>
            )}
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <div
              style={{
                background: '#0C0C0F',
                color: '#F3F0E8',
                borderRadius: 14,
                padding: '10px 14px',
                fontSize: 12.5,
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 700,
              }}
            >
              <span>{personA.shortName}: {formatNumberRu(personA.laughterCount)}😂</span>
              <span>{personB.shortName}: {formatNumberRu(personB.laughterCount)}😂</span>
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'warm-moments': {
      const idx = slide.itemIndex || 0;
      const warmPool = approvedMoments.filter((m) => m.category === 'warm');
      const warmMoment = warmPool[idx] || warmPool[0];
      const rel = data.resolvedRelationshipMode;
      const warmHeading =
        idx > 0 && warmMoment
          ? warmMoment.title
          : data.totalLoveMessages > 0 && rel !== 'work'
            ? `${formatNumberRu(data.totalLoveMessages)} ${pluralizeRu(
                data.totalLoveMessages,
                'признание в любви',
                'признания в любви',
                'признаний в любви'
              )}`
            : rel === 'friends'
              ? 'Братский саппорт и тёплые моменты'
              : rel === 'work'
                ? 'Моменты поддержки и командного духа'
                : 'Слова поддержки, которые грели год';
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: slide.themeBg || '#1D0919',
            color: slide.themeFg || '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <FlutedWave colors={[slide.accent || '#FF2B8E', '#FF6B00', '#8B6EFF']} height="26%" />

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <span
              style={{
                background: '#FF2B8E',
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
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, lineHeight: 1.06, margin: '10px 0 0' }}>
              {warmHeading}
            </h2>
            {idx === 0 && data.totalLoveMessages > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 6,
                  marginTop: 10,
                }}
              >
                <span
                  style={{
                    background: 'rgba(255,43,142,0.2)',
                    border: '1px solid rgba(255,43,142,0.55)',
                    borderRadius: 999,
                    padding: '4px 10px',
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: '#FFB3DF',
                  }}
                >
                  {personA.shortName}: {formatNumberRu(personA.loveCount)} ❤️
                </span>
                <span
                  style={{
                    background: 'rgba(255,43,142,0.2)',
                    border: '1px solid rgba(255,43,142,0.55)',
                    borderRadius: 999,
                    padding: '4px 10px',
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: '#FFB3DF',
                  }}
                >
                  {personB.shortName}: {formatNumberRu(personB.loveCount)} ❤️
                </span>
              </div>
            )}
          </PosterReveal>

          <PosterReveal delay={0.14} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 9 }}>
            {warmMoment ? (
              warmMoment.lines.slice(0, 2).map((line, i) => (
                <QuotePosterCard
                  key={`${line.messageId}-${i}`}
                  line={line}
                  privacyMode={config.privacyMode}
                  accent="#FF2B8E"
                  dark
                />
              ))
            ) : (
              <div
                style={{
                  background: 'rgba(255,43,142,0.16)',
                  border: '1.5px solid #FF2B8E',
                  borderRadius: 18,
                  padding: 18,
                  fontSize: 15,
                  lineHeight: 1.5,
                }}
              >
                Даже в самые загруженные недели вы находили время проверить, как друг у друга дела.
              </div>
            )}
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontSize: 12.5, color: '#FF9CE0', fontWeight: 600 }}>
              Реакций отправлено: {formatNumberRu(personA.reactionsReceived + personB.reactionsReceived)} ❤️
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'topics':
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#F4F0E7',
            color: '#0C0C0F',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          {/* Red/orange pop-dot circles inspired by Reference 1 ("Your Top Genres") */}
          <svg
            viewBox="0 0 360 640"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          >
            {[
              [275, 290, 26, '#FF2E17'],
              [315, 345, 22, '#0C0C0F'],
              [255, 400, 24, '#FF2E17'],
              [310, 455, 20, '#FF2E17'],
              [240, 505, 18, '#0C0C0F'],
              [295, 550, 26, '#FF2E17'],
            ].map(([cx, cy, r, fill], idx) => (
              <circle key={idx} cx={Number(cx)} cy={Number(cy)} r={Number(r)} fill={String(fill)} opacity="0.88" />
            ))}
          </svg>

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 800, color: '#FF2E17' }}>
              {slide.eyebrow}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, lineHeight: 1.06, margin: '6px 0 0' }}>
              Главные сюжеты 2026 года
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 8 }}>
            {data.topics.slice(0, 5).map((t, i) => (
              <div
                key={t.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  transform: i % 2 === 0 ? 'rotate(-1deg)' : 'rotate(0.8deg)',
                }}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 900, fontSize: 15, width: 18 }}>
                  {i + 1}
                </span>
                <div
                  style={{
                    background: i === 0 ? '#FF2E17' : '#0C0C0F',
                    color: i === 0 ? '#F4F0E7' : '#F4F0E7',
                    borderRadius: 8,
                    padding: i === 0 ? '9px 13px' : '7px 12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 10,
                    boxShadow: i === 0 ? '4px 4px 0 #0C0C0F' : '3px 3px 0 #FFE600',
                    maxWidth: 'calc(100% - 28px)',
                  }}
                >
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: i === 0 ? 15.5 : 14 }}>
                    {t.emoji} {t.label}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, color: i === 0 ? '#FFE600' : '#CCFF00', fontWeight: 800 }}>
                    {t.sharePercent}%
                  </span>
                </div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>
              Подсчитано по ключевым смысловым кластерам вашей переписки
            </div>
          </PosterReveal>
        </div>
      );

    case 'contrasts':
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
          <PosterReveal exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: '#8B6EFF' }}>
              {slide.eyebrow}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 27, lineHeight: 1.06, margin: '6px 0 0' }}>
              Два характера в одном чате
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ display: 'grid', gap: 10 }}>
            {data.contrasts.slice(0, 3).map((c) => (
              <div
                key={c.id}
                style={{
                  background: '#FFFFFF',
                  border: '2px solid #0C0C0F',
                  borderRadius: 16,
                  padding: '12px 14px',
                  boxShadow: '4px 4px 0 #8B6EFF',
                }}
              >
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 800, marginBottom: 4 }}>
                  {c.title}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1E3BFF', marginBottom: 4 }}>
                  {c.personALabel} · {c.personBLabel}
                </div>
                <div style={{ fontSize: 12, opacity: 0.78, lineHeight: 1.35 }}>{c.detail}</div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>
              Именно эти контрасты делают диалог живым.
            </div>
          </PosterReveal>
        </div>
      );

    case 'nominations': {
      const pageIdx = slide.itemIndex || 0;
      const slice = approvedNominations.slice(pageIdx * 4, pageIdx * 4 + 4);
      const accent = slide.accent || '#FFE600';
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: slide.themeBg || '#0C0C0F',
            color: slide.themeFg || '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <EditorialSwirlBackdrop lineColor="#F3F0E8" accentColor={accent} opacity={0.3} />

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <span
              style={{
                display: 'inline-block',
                background: accent,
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
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 27, lineHeight: 1.06, margin: '8px 0 0' }}>
              {pageIdx === 0 ? 'Победители года 🏆' : 'И ещё награды года 🎖️'}
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 9 }}>
            {slice.map((nom, idx) => (
              <div
                key={nom.id}
                style={{
                  background: '#171720',
                  border: `2px solid ${accent}`,
                  borderRadius: 15,
                  padding: '10px 13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  transform: idx % 2 === 0 ? 'rotate(-0.8deg)' : 'rotate(0.8deg)',
                  boxShadow: `4px 4px 0 ${accent}`,
                }}
              >
                <span style={{ fontSize: 27 }}>{nom.badgeEmoji}</span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 13.5, color: accent }}>{nom.title}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 2 }}>
                    {nom.winnerName} ·{' '}
                    <span style={{ fontFamily: 'var(--font-mono)', color: '#00C4FF', fontWeight: 500 }}>
                      {nom.evidenceStat}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <MarqueeBanner
              text="ЗОЛОТЫЕ НОМИНАЦИИ TELEGRAM WRAPPED 2026"
              bg={accent}
              fg="#0C0C0F"
              exportMode={exportMode}
            />
          </PosterReveal>
        </div>
      );
    }

    case 'fun-facts':
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#8B6EFF',
            color: '#0C0C0F',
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
                background: '#0C0C0F',
                color: '#CCFF00',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: 999,
              }}
            >
              {slide.eyebrow}
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, lineHeight: 1.06, margin: '10px 0 0' }}>
              Мелочи, из которых сложился год
            </h2>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ display: 'grid', gap: 10 }}>
            {data.funFacts.slice(0, 4).map((f) => (
              <div
                key={f.id}
                style={{
                  background: '#F3F0E8',
                  border: '2px solid #0C0C0F',
                  borderRadius: 15,
                  padding: '10px 13px',
                  boxShadow: '4px 4px 0 #0C0C0F',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 2 }}>
                  {f.emoji} {f.headline}
                </div>
                <div style={{ fontSize: 11.8, opacity: 0.78, lineHeight: 1.35 }}>{f.detail}</div>
              </div>
            ))}
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 700 }}>
              Все числа подтверждены локальным анализом экспорта
            </div>
          </PosterReveal>
        </div>
      );

    case 'finale': {
      const rel = data.resolvedRelationshipMode;
      const finaleLine =
        rel === 'friends'
          ? `За этими ${formatNumberRu(data.totalMessages)} ${pluralizeRu(data.totalMessages, 'сообщением', 'сообщениями', 'сообщениями')} — ${data.activeDaysCount} дней на связи, ${formatNumberRu(data.totalLaughterMessages)} поводов поржать и братство, проверенное 2026 годом.`
          : rel === 'work'
            ? `За этими ${formatNumberRu(data.totalMessages)} ${pluralizeRu(data.totalMessages, 'сообщением', 'сообщениями', 'сообщениями')} — ${data.activeDaysCount} рабочих дней плечом к плечу, ${formatNumberRu(data.totalLaughterMessages)} поводов разрядить обстановку и тысячи решённых задач.`
            : `За этими ${formatNumberRu(data.totalMessages)} ${pluralizeRu(data.totalMessages, 'сообщением', 'сообщениями', 'сообщениями')} — ${data.activeDaysCount} дней присутствия в жизни друг друга, ${formatNumberRu(data.totalLaughterMessages)} поводов посмеяться и свой уникальный язык.`;
      const finaleBadge =
        rel === 'friends'
          ? 'В 2027 — ещё больше легендарных историй 🤝'
          : rel === 'work'
            ? 'Мощный год позади — вперёд в 2027 🚀'
            : 'Дальше — больше в 2027 ❤️';

      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            background: '#0A0A0E',
            color: '#F3F0E8',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '58px 22px 64px',
            overflow: 'hidden',
          }}
        >
          <FlutedWave colors={['#1EFF96', '#00C4FF', '#8B6EFF']} height="26%" />
          <EditorialSwirlBackdrop lineColor="#F3F0E8" accentColor="#1EFF96" opacity={0.28} />

          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <span
              style={{
                display: 'inline-block',
                background: '#0C0C0F',
                color: '#1EFF96',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: 999,
              }}
            >
              {slide.eyebrow}
            </span>
          </PosterReveal>

          <PosterReveal delay={0.12} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                background: 'rgba(18,18,25,0.92)',
                border: '2px solid #1EFF96',
                borderRadius: 20,
                padding: '18px 16px',
                boxShadow: '6px 6px 0 #8B6EFF',
              }}
            >
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 28,
                  lineHeight: 1.08,
                  margin: '0 0 12px',
                  color: '#CCFF00',
                }}
              >
                {personA.shortName} & {personB.shortName}
              </h2>
              <p style={{ fontSize: 14.5, lineHeight: 1.55, color: 'rgba(243,240,232,0.9)', margin: 0 }}>
                {finaleLine}
              </p>
              <div
                style={{
                  marginTop: 16,
                  display: 'inline-block',
                  background: '#1EFF96',
                  color: '#0C0C0F',
                  fontWeight: 800,
                  fontSize: 13,
                  padding: '8px 14px',
                  borderRadius: 999,
                }}
              >
                {finaleBadge}
              </div>
            </div>
          </PosterReveal>

          <PosterReveal delay={0.22} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, opacity: 0.72 }}>
              На следующем экране — ваша общая карточка для сохранения в 1080×1920 →
            </div>
          </PosterReveal>
        </div>
      );
    }

    case 'summary-poster': {
      const topNom = approvedNominations[0];
      const showMedia =
        Boolean(data.liveMedia?.enabled) &&
        config.privacyMode !== 'no-quotes' &&
        config.privacyMode !== 'stats-only';
      const selectedPhotos = showMedia
        ? data.liveMedia?.photos.filter((p) => p.selected !== false) || []
        : [];
      const heroPhoto =
        selectedPhotos.find((p) => p.isHero) || selectedPhotos[0];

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
            padding: '50px 20px 54px',
            overflow: 'hidden',
          }}
        >
          {/* Reference Image 2 inspired ribbed graphic crown */}
          <FlutedWave colors={['#00C4FF', '#1E3BFF', '#FF2B8E']} height="30%" />
          <CornerTargetRings ringColor="rgba(12,12,15,0.12)" strokeWidth={8} />

          {/* Center Hero Photo (if selected) + Dark Editorial Badge */}
          <PosterReveal exportMode={exportMode} style={{ position: 'relative', zIndex: 2, marginTop: 8 }}>
            {heroPhoto ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    background: '#FFFFFF',
                    padding: 4,
                    borderRadius: 14,
                    border: '2.5px solid #0C0C0F',
                    boxShadow: '5px 5px 0 #0C0C0F',
                    flexShrink: 0,
                    transform: 'rotate(-2deg)',
                  }}
                >
                  <img
                    src={heroPhoto.url}
                    alt={heroPhoto.dateLabel}
                    style={{
                      width: 96,
                      height: 96,
                      objectFit: 'cover',
                      borderRadius: 9,
                      display: 'block',
                    }}
                  />
                </div>
                <div
                  style={{
                    background: '#0C0C0F',
                    color: '#F3F0E8',
                    borderRadius: 16,
                    padding: '12px 14px',
                    flex: 1,
                    minWidth: 0,
                    boxShadow: '5px 5px 0 #FF2B8E',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, color: '#CCFF00', letterSpacing: '0.08em' }}>
                    TELEGRAM WRAPPED · 2026
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 900, marginTop: 3 }}>
                    {personA.shortName} × {personB.shortName}
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(243,240,232,0.72)', marginTop: 2 }}>
                    {data.periodStartLabel} — {data.periodEndLabel}
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  background: '#0C0C0F',
                  color: '#F3F0E8',
                  borderRadius: 18,
                  padding: '16px 18px',
                  boxShadow: '6px 6px 0 #FF2B8E',
                }}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#CCFF00', letterSpacing: '0.1em' }}>
                  TELEGRAM WRAPPED · 2026
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 900, marginTop: 4 }}>
                  {personA.shortName} × {personB.shortName}
                </div>
                <div style={{ fontSize: 12, color: 'rgba(243,240,232,0.72)', marginTop: 3 }}>
                  {data.periodStartLabel} — {data.periodEndLabel}
                </div>
              </div>
            )}
          </PosterReveal>

          {/* Two editorial columns inspired by Reference Image 2 */}
          <PosterReveal
            delay={0.12}
            exportMode={exportMode}
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              margin: '12px 0',
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.72, marginBottom: 6 }}>
                Главные рекорды
              </div>
              <div style={{ display: 'grid', gap: 5, fontSize: 12.5, fontWeight: 700 }}>
                <div>1. {data.activeDaysCount} активн. дней</div>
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
              <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.72, marginBottom: 6 }}>
                Вайб года
              </div>
              <div style={{ display: 'grid', gap: 5, fontSize: 12.5, fontWeight: 700 }}>
                <div>• {personA.percentage}% / {personB.percentage}%</div>
                <div>• Слова: {formatNumberRu(data.totalWords)}</div>
                <div>• Топ эмодзи: {data.topEmojis.slice(0, 3).map((e) => e.emoji).join(' ')}</div>
                {data.phraseOfTheYear && (
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    • «{data.phraseOfTheYear.phrase}»
                  </div>
                )}
                {topNom && (
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    • {topNom.badgeEmoji} {topNom.winnerName}
                  </div>
                )}
              </div>
            </div>
          </PosterReveal>

          {/* Bottom bold stat & brand footer */}
          <PosterReveal delay={0.2} exportMode={exportMode} style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.75 }}>Сообщений вместе</div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 44,
                fontWeight: 900,
                lineHeight: 0.96,
                letterSpacing: '-0.04em',
              }}
            >
              <AnimatedNumber value={data.totalMessages} exportMode={exportMode} />
            </div>

            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: '2px solid #0C0C0F',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: 11,
                letterSpacing: '0.04em',
              }}
            >
              <span>TG WRAPPED 2026</span>
              <span>LOCAL EDITION</span>
            </div>
          </PosterReveal>
        </div>
      );
    }

    default:
      return null;
  }
}
