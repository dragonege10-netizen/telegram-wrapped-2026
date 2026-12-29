import { useEffect, useId, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PrivacyMode, QuoteLine } from '../../types/wrapped';
import { maskQuoteForPrivacy } from '../../utils/formatters';

export type PosterTheme =
  | 'lime'
  | 'tangerine'
  | 'mint'
  | 'violet'
  | 'cobalt'
  | 'plum'
  | 'obsidian';

export type ChromeShape =
  | 'asterisk'
  | 'quotes'
  | 'play-circle'
  | 'bubble'
  | 'flower'
  | 'heart'
  | 'moon'
  | 'bolt'
  | 'crown';

const POSTER_THEMES: Record<
  PosterTheme,
  {
    bg: string;
    fg: string;
    muted: string;
    frame: string;
    orbit: string;
    sparkle: string;
    pillBg?: string;
  }
> = {
  lime: {
    bg: 'radial-gradient(circle at 12% 10%, #A9FF78 0%, transparent 45%), linear-gradient(155deg, #8CF588 0%, #C8FF57 52%, #EEFF6D 100%)',
    fg: '#140B29',
    muted: 'rgba(20,11,41,0.72)',
    frame: 'rgba(20,11,41,0.18)',
    orbit: 'rgba(20,11,41,0.28)',
    sparkle: '#140B29',
  },
  tangerine: {
    bg: 'radial-gradient(circle at 15% 15%, #FF6B5A 0%, transparent 50%), linear-gradient(150deg, #FF6D4F 0%, #FF8C42 54%, #FFB443 100%)',
    fg: '#140B29',
    muted: 'rgba(20,11,41,0.75)',
    frame: 'rgba(20,11,41,0.18)',
    orbit: 'rgba(20,11,41,0.26)',
    sparkle: '#140B29',
  },
  mint: {
    bg: 'radial-gradient(circle at 80% 15%, #9BFFE8 0%, transparent 45%), linear-gradient(155deg, #52F7D8 0%, #72F8DB 52%, #A6FFE8 100%)',
    fg: '#120C28',
    muted: 'rgba(18,12,40,0.74)',
    frame: 'rgba(18,12,40,0.16)',
    orbit: 'rgba(18,12,40,0.26)',
    sparkle: '#120C28',
  },
  violet: {
    bg: 'radial-gradient(circle at 78% 42%, #741D92 0%, #38106E 54%, #1E0742 100%)',
    fg: '#FFFFFF',
    muted: 'rgba(255,255,255,0.86)',
    frame: 'rgba(255,255,255,0.22)',
    orbit: 'rgba(255,255,255,0.34)',
    sparkle: '#FFFFFF',
  },
  cobalt: {
    bg: 'radial-gradient(circle at 82% 45%, #1D5EFF 0%, #1032CE 54%, #071A94 100%)',
    fg: '#FFFFFF',
    muted: 'rgba(255,255,255,0.88)',
    frame: 'rgba(255,255,255,0.24)',
    orbit: 'rgba(255,255,255,0.32)',
    sparkle: '#FFFFFF',
  },
  plum: {
    bg: 'radial-gradient(circle at 70% 35%, #750E49 0%, #320624 58%, #150310 100%)',
    fg: '#FFFFFF',
    muted: 'rgba(255,255,255,0.86)',
    frame: 'rgba(255,255,255,0.22)',
    orbit: 'rgba(255,155,214,0.36)',
    sparkle: '#FF9CE0',
  },
  obsidian: {
    bg: 'radial-gradient(circle at 78% 26%, #201545 0%, #100C1C 60%, #07060C 100%)',
    fg: '#FFFFFF',
    muted: 'rgba(255,255,255,0.84)',
    frame: 'rgba(255,255,255,0.2)',
    orbit: 'rgba(204,255,0,0.32)',
    sparkle: '#CCFF00',
  },
};

export function LuminousPosterShell({
  theme,
  tag,
  slideNumber,
  totalSlides,
  children,
}: {
  theme: PosterTheme;
  tag: string;
  slideNumber?: number;
  totalSlides?: number;
  children: React.ReactNode;
}) {
  const t = POSTER_THEMES[theme];
  const counterLabel =
    slideNumber && totalSlides
      ? `${String(slideNumber).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`
      : '2026';

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: t.bg,
        color: t.fg,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '30px 20px 46px',
        overflow: 'hidden',
      }}
    >
      {/* Thin inset editorial hairline frame matching glossy poster style */}
      <div
        style={{
          position: 'absolute',
          inset: 9,
          borderRadius: 24,
          border: `1px solid ${t.frame}`,
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Top row: oval outline capsule left + tabular counter right */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <span
          style={{
            display: 'inline-block',
            border: `1.3px solid ${t.fg}`,
            borderRadius: 999,
            padding: '4px 12px',
            fontFamily: 'var(--font-sans)',
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '-0.01em',
            lineHeight: 1.15,
            maxWidth: '72%',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {tag}
        </span>

        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11.5,
            fontWeight: 700,
            letterSpacing: '0.02em',
            opacity: 0.9,
          }}
        >
          {counterLabel}
        </span>
      </div>

      {children}
    </div>
  );
}

/** Orbital wireframe ellipses + crisp 4-point sparkles behind the central chrome object */
export function OrbitalSparkles({
  theme = 'lime',
}: {
  theme?: PosterTheme;
}) {
  const t = POSTER_THEMES[theme];
  return (
    <svg
      viewBox="0 0 320 220"
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width: '108%',
        height: 'auto',
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      <g transform="rotate(-11 160 110)" fill="none" stroke={t.orbit} strokeWidth="1.05">
        <ellipse cx="160" cy="110" rx="152" ry="44" />
        <ellipse cx="160" cy="112" rx="140" ry="38" opacity="0.65" />
      </g>
      {/* 4-point stars */}
      <path d="M44,82 Q44,94 32,94 Q44,94 44,106 Q44,94 56,94 Q44,94 44,82 Z" fill={t.sparkle} opacity="0.88" />
      <path d="M266,58 Q266,65 259,65 Q266,65 266,72 Q266,65 273,65 Q266,65 266,58 Z" fill={t.sparkle} opacity="0.82" />
      <path d="M262,140 Q262,155 247,155 Q262,155 262,170 Q262,155 277,155 Q262,155 262,140 Z" fill={t.sparkle} opacity="0.92" />
      <path d="M62,146 Q62,152 56,152 Q62,152 62,158 Q62,152 68,152 Q62,152 62,146 Z" fill={t.sparkle} opacity="0.72" />
    </svg>
  );
}

const CHROME_PALETTES: Record<
  ChromeShape,
  { c1: string; c2: string; c3: string; glow: string; rim: string }
> = {
  asterisk: { c1: '#FFB3DC', c2: '#C81E8C', c3: '#FFAF5A', glow: 'rgba(200,30,140,0.34)', rim: '#FFF3FA' },
  quotes: { c1: '#CFC4FF', c2: '#4615B8', c3: '#A894FF', glow: 'rgba(70,21,184,0.35)', rim: '#FFFFFF' },
  'play-circle': { c1: '#EBF4FF', c2: '#3F4FE0', c3: '#88C8FF', glow: 'rgba(63,79,224,0.3)', rim: '#FFFFFF' },
  bubble: { c1: '#FFE985', c2: '#C83B12', c3: '#FF9E3B', glow: 'rgba(255,158,59,0.36)', rim: '#FFF8D6' },
  flower: { c1: '#C4FFF8', c2: '#1C5ED6', c3: '#73F2E8', glow: 'rgba(115,242,232,0.35)', rim: '#FFFFFF' },
  heart: { c1: '#FFC4E8', c2: '#D90B6C', c3: '#FF70A6', glow: 'rgba(255,43,142,0.38)', rim: '#FFF2FA' },
  moon: { c1: '#FFF0A8', c2: '#6B48F5', c3: '#B79EFF', glow: 'rgba(139,110,255,0.36)', rim: '#FFFFFF' },
  bolt: { c1: '#F4FF99', c2: '#0F8B4C', c3: '#6CFF9F', glow: 'rgba(30,255,150,0.32)', rim: '#FFFFFF' },
  crown: { c1: '#FFF1A6', c2: '#B85400', c3: '#FFBE3B', glow: 'rgba(255,190,59,0.35)', rim: '#FFFFFF' },
};

/** Procedural 3D ribbed glossy metallic chrome sculpture with orbital rings & sparkles */
export function ChromeSculpture({
  shape,
  theme = 'lime',
  size = 178,
  exportMode = false,
}: {
  shape: ChromeShape;
  theme?: PosterTheme;
  size?: number;
  exportMode?: boolean;
}) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const pal = CHROME_PALETTES[shape];
  const gradId = `cg-${uid}`;
  const specId = `cs-${uid}`;
  const ribId = `cr-${uid}`;
  const clipId = `cc-${uid}`;

  const renderShapeGeometry = () => {
    switch (shape) {
      case 'asterisk':
        return (
          <g transform="translate(100 100)">
            {[0, 45, 90, 135].map((deg) => (
              <rect
                key={deg}
                x="-14"
                y="-76"
                width="28"
                height="152"
                rx="10"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="28" />
          </g>
        );
      case 'quotes':
        return (
          <g>
            {/* Left plump comma-quote */}
            <path d="M58,42 C76,42 90,57 90,77 C90,104 75,134 45,154 C39,158 31,153 33,146 C37,134 45,123 48,113 C32,107 24,93 24,77 C24,57 39,42 58,42 Z" />
            {/* Right plump comma-quote */}
            <path d="M138,42 C156,42 170,57 170,77 C170,104 155,134 125,154 C119,158 111,153 113,146 C117,134 125,123 128,113 C112,107 104,93 104,77 C104,57 119,42 138,42 Z" />
          </g>
        );
      case 'play-circle':
        return (
          <g>
            <path
              fillRule="evenodd"
              d="M100,18 A82,82 0 1,0 100,182 A82,82 0 1,0 100,18 Z M100,38 A62,62 0 1,1 100,162 A62,62 0 1,1 100,38 Z"
            />
            <path d="M82,66 C82,60 89,57 94,60 L138,94 C143,97 143,103 138,106 L94,140 C89,143 82,140 82,134 Z" />
          </g>
        );
      case 'bubble':
        return (
          <path
            fillRule="evenodd"
            d="M42,38 L158,38 C174,38 186,50 186,66 L186,124 C186,140 174,152 158,152 L82,152 L52,180 C47,184 40,180 42,174 L48,152 L42,152 C26,152 14,140 14,124 L14,66 C14,50 26,38 42,38 Z M54,95 A12,12 0 1,0 78,95 A12,12 0 1,0 54,95 Z M88,95 A12,12 0 1,0 112,95 A12,12 0 1,0 88,95 Z M122,95 A12,12 0 1,0 146,95 A12,12 0 1,0 122,95 Z"
          />
        );
      case 'flower':
        return (
          <g transform="translate(100 100)">
            {Array.from({ length: 12 }).map((_, i) => (
              <ellipse
                key={i}
                cx="0"
                cy="-52"
                rx="15"
                ry="32"
                transform={`rotate(${i * 30})`}
              />
            ))}
            <circle cx="0" cy="0" r="24" />
          </g>
        );
      case 'heart':
        return (
          <path d="M100,172 C96,172 22,122 22,68 C22,42 42,24 66,24 C81,24 94,32 100,44 C106,32 119,24 134,24 C158,24 178,42 178,68 C178,122 104,172 100,172 Z" />
        );
      case 'moon':
        return (
          <g>
            <path d="M118,22 C74,26 40,62 40,104 C40,148 76,182 120,182 C142,182 162,172 176,156 C158,162 138,158 122,146 C96,126 92,84 114,56 C122,45 133,36 146,32 C137,25 128,22 118,22 Z" />
            <path d="M148,54 Q148,70 132,70 Q148,70 148,86 Q148,70 164,70 Q148,70 148,54 Z" />
          </g>
        );
      case 'bolt':
        return (
          <path d="M118,16 L44,108 L96,108 L80,184 L158,88 L104,88 Z" />
        );
      case 'crown':
        return (
          <path d="M24,154 L32,62 L72,102 L100,44 L128,102 L168,62 L176,154 Z" />
        );
    }
  };

  const innerContent = (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: size + 26,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <OrbitalSparkles theme={theme} />
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        style={{
          position: 'relative',
          zIndex: 2,
          overflow: 'visible',
          filter: `drop-shadow(0 16px 26px ${pal.glow})`,
        }}
      >
        <defs>
          <radialGradient id={gradId} cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor={pal.rim} />
            <stop offset="28%" stopColor={pal.c1} />
            <stop offset="68%" stopColor={pal.c2} />
            <stop offset="100%" stopColor={pal.c3} />
          </radialGradient>
          <linearGradient id={specId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
            <stop offset="32%" stopColor={pal.c3} stopOpacity="0.35" />
            <stop offset="56%" stopColor="#000000" stopOpacity="0.22" />
            <stop offset="85%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="100%" stopColor={pal.c1} stopOpacity="0.55" />
          </linearGradient>
          {/* Horizontal ribbed scanline overlay characteristic of the chrome sculptures */}
          <pattern id={ribId} width="10" height="4.4" patternUnits="userSpaceOnUse">
            <rect x="0" y="0" width="10" height="1.9" fill="#FFFFFF" fillOpacity="0.55" />
            <rect x="0" y="1.9" width="10" height="2.5" fill="#180D36" fillOpacity="0.22" />
          </pattern>
          <clipPath id={clipId}>{renderShapeGeometry()}</clipPath>
        </defs>

        {/* Base 3D chrome body */}
        <g fill={`url(#${gradId})`} stroke={pal.rim} strokeWidth="2.2" strokeLinejoin="round">
          {renderShapeGeometry()}
        </g>

        {/* Metallic specular reflection sweep + ribbed chrome lines clipped inside shape */}
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="0" width="200" height="200" fill={`url(#${specId})`} />
          <rect x="0" y="0" width="200" height="200" fill={`url(#${ribId})`} />
        </g>

        {/* Sharp glossy rim outline */}
        <g fill="none" stroke={pal.rim} strokeOpacity="0.75" strokeWidth="1.4">
          {renderShapeGeometry()}
        </g>
      </svg>
    </div>
  );

  if (exportMode) {
    return innerContent;
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.86, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {innerContent}
    </motion.div>
  );
}

/** Shared condensed display headline styling matching poster aesthetic */
export function PosterHeadline({
  children,
  fontSize = 62,
  align = 'center',
}: {
  children: React.ReactNode;
  fontSize?: number;
  align?: 'center' | 'left';
}) {
  return (
    <h2
      style={{
        fontFamily: 'var(--font-poster)',
        fontSize,
        fontWeight: 700,
        lineHeight: 0.94,
        letterSpacing: '-0.02em',
        textTransform: 'uppercase',
        textAlign: align,
        margin: 0,
        wordBreak: 'break-word',
      }}
    >
      {children}
    </h2>
  );
}

/** Shared bottom lowercase punchline caption styling */
export function PosterPunchline({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        position: 'relative',
        zIndex: 5,
        fontFamily: 'var(--font-sans)',
        fontSize: 16,
        fontWeight: 700,
        lineHeight: 1.28,
        letterSpacing: '-0.02em',
      }}
    >
      {children}
    </div>
  );
}

export function AnimatedNumber({
  value,
  exportMode = false,
  suffix = '',
  prefix = '',
}: {
  value: number;
  exportMode?: boolean;
  suffix?: string;
  prefix?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(exportMode || prefersReduced ? value : 0);

  useEffect(() => {
    if (exportMode || prefersReduced) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const duration = 900;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, exportMode, prefersReduced]);

  return (
    <span>
      {prefix}
      {display.toLocaleString('ru-RU')}
      {suffix}
    </span>
  );
}

/** High-contrast concentric op-art target / spiral backdrop */
export function OpArtCircles({
  stroke = '#0C0C0F',
  opacity = 0.9,
}: {
  stroke?: string;
  opacity?: number;
}) {
  return (
    <svg
      viewBox="0 0 600 900"
      preserveAspectRatio="xMidYMid slice"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        opacity,
        pointerEvents: 'none',
      }}
    >
      <g fill="none" stroke={stroke} strokeWidth="22">
        {Array.from({ length: 13 }).map((_, idx) => (
          <circle key={idx} cx="300" cy="430" r={40 + idx * 44} />
        ))}
      </g>
      <g fill="none" stroke={stroke} strokeWidth="14" opacity="0.45">
        {Array.from({ length: 8 }).map((_, idx) => (
          <circle key={idx} cx="520" cy="110" r={24 + idx * 32} />
        ))}
      </g>
    </svg>
  );
}

/** Dynamic swept fluted/ribbed gradient ribbon inspired by bold editorial posters */
export function FlutedWave({
  colors = ['#00C4FF', '#8B6EFF', '#FF2B8E'],
  height = '38%',
}: {
  colors?: [string, string, string];
  height?: string;
}) {
  const gradId = `flute-${colors[0].replace('#', '')}-${colors[1].replace('#', '')}`;
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <svg
        viewBox="0 0 600 320"
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors[0]} />
            <stop offset="52%" stopColor={colors[1]} />
            <stop offset="100%" stopColor={colors[2]} />
          </linearGradient>
        </defs>
        <path
          d="M-30,0 L630,0 L630,190 C500,260 360,90 210,220 C110,305 20,245 -30,210 Z"
          fill={`url(#${gradId})`}
        />
        <path
          d="M-20,60 C140,10 270,260 440,140 C530,78 585,125 630,155 L630,0 L-20,0 Z"
          fill="rgba(0,0,0,0.22)"
        />
      </svg>
      <div
        className="ribbed-overlay"
        style={{
          position: 'absolute',
          inset: 0,
        }}
      />
    </div>
  );
}

/** Thin flowing vector loops + corner diagonal hatch */
export function EditorialSwirlBackdrop({
  lineColor = '#F3F0E8',
  accentColor = '#9B8CFF',
  opacity = 0.42,
}: {
  lineColor?: string;
  accentColor?: string;
  opacity?: number;
}) {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      <svg
        viewBox="0 0 400 700"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity }}
      >
        <path d="M-40,105 C110,15 260,210 440,65" fill="none" stroke={lineColor} strokeWidth="1.4" />
        <path d="M-35,148 C155,70 250,275 435,150" fill="none" stroke={accentColor} strokeWidth="1.6" />
        <path d="M-25,520 C145,420 275,615 440,490" fill="none" stroke={lineColor} strokeWidth="1.3" />
        <path d="M220,-20 C310,120 190,220 390,320" fill="none" stroke={accentColor} strokeWidth="1.2" opacity="0.65" />
      </svg>
    </div>
  );
}

/** Concentric corner target & graphic rays behind featured photo frames */
export function CornerTargetRings({
  ringColor = '#FFE600',
  strokeWidth = 10,
}: {
  ringColor?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 400 700"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    >
      <g fill="none" stroke={ringColor} strokeWidth={strokeWidth} opacity="0.88">
        {[34, 62, 90, 118, 146].map((r) => (
          <circle key={r} cx="350" cy="245" r={r} />
        ))}
      </g>
    </svg>
  );
}

/** Kinetic scrolling marquee banner */
export function MarqueeBanner({
  text,
  bg = '#0C0C0F',
  fg = '#CCFF00',
  exportMode = false,
}: {
  text: string;
  bg?: string;
  fg?: string;
  exportMode?: boolean;
}) {
  const repeated = `${text}  ★  ${text}  ★  ${text}  ★  `;
  return (
    <div
      style={{
        background: bg,
        color: fg,
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        padding: '7px 0',
        fontFamily: 'var(--font-mono)',
        fontWeight: 700,
        fontSize: 11,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        borderTop: `1px solid ${fg}33`,
        borderBottom: `1px solid ${fg}33`,
      }}
    >
      <div className={exportMode ? '' : 'marquee-track'}>
        <span>{repeated}</span>
        {!exportMode && <span>{repeated}</span>}
      </div>
    </div>
  );
}

/** Clean high-contrast paper/ink quote card matching the luminous poster language */
export function QuotePosterCard({
  line,
  privacyMode,
  accent = '#140B29',
  dark = false,
}: {
  line: QuoteLine;
  privacyMode: PrivacyMode;
  accent?: string;
  dark?: boolean;
}) {
  const safeText = maskQuoteForPrivacy(line.text, privacyMode);

  return (
    <div
      style={{
        background: dark ? '#110B22' : '#FFFDF7',
        color: dark ? '#FFFFFF' : '#120B29',
        border: `1.5px solid ${dark ? 'rgba(255,255,255,0.28)' : '#120B29'}`,
        borderRadius: 18,
        padding: '12px 14px',
        boxShadow: dark
          ? '0 10px 24px rgba(0,0,0,0.42)'
          : '0 8px 20px rgba(18,11,41,0.16)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 6,
        }}
      >
        <span
          style={{
            background: dark ? '#CCFF00' : accent,
            color: dark ? '#120B29' : '#FFFFFF',
            fontWeight: 800,
            fontSize: 11,
            padding: '2px 9px',
            borderRadius: 999,
          }}
        >
          {line.authorName}
        </span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            fontWeight: 600,
            color: dark ? '#D4CEE6' : '#4C4663',
          }}
        >
          {line.dateLabel} · {line.timeLabel}
        </span>
      </div>
      <div
        style={{
          fontSize: 14.2,
          lineHeight: 1.4,
          fontWeight: 600,
          wordBreak: 'break-word',
        }}
      >
        {safeText}
      </div>
      {line.reactionEmojis && line.reactionEmojis.length > 0 && (
        <div style={{ marginTop: 6, fontSize: 13 }}>
          {line.reactionEmojis.slice(0, 4).join(' ')}
        </div>
      )}
    </div>
  );
}

/** Motion wrapper that cleanly disables entry delay during PNG export */
export function PosterReveal({
  children,
  delay = 0,
  exportMode = false,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  exportMode?: boolean;
  style?: React.CSSProperties;
}) {
  if (exportMode) {
    return <div style={style}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.38, delay, ease: [0.22, 1, 0.36, 1] }}
      style={style}
    >
      {children}
    </motion.div>
  );
}
