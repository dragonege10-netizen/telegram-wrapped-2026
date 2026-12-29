import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PrivacyMode, QuoteLine } from '../../types/wrapped';
import { maskQuoteForPrivacy } from '../../utils/formatters';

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
      // Ease out cubic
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

/** Thin flowing vector loops + corner diagonal hatch inspired by Spotify Wrapped posters */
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
      <div
        style={{
          position: 'absolute',
          right: -12,
          bottom: -12,
          width: 124,
          height: 124,
          backgroundImage: `repeating-linear-gradient(45deg, ${lineColor} 0, ${lineColor} 7px, transparent 7px, transparent 14px)`,
          opacity: 0.14,
        }}
      />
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
      <g fill="none" stroke={ringColor} strokeWidth={strokeWidth} opacity="0.92">
        {[34, 62, 90, 118, 146].map((r) => (
          <circle key={r} cx="350" cy="245" r={r} />
        ))}
      </g>
      <g fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5">
        <path d="M-20,210 C80,140 165,250 230,190" />
        <path d="M-10,590 C120,515 240,625 380,545" />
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

/** Editorial quote card respecting privacy mode */
export function QuotePosterCard({
  line,
  privacyMode,
  accent = '#CCFF00',
  dark = true,
}: {
  line: QuoteLine;
  privacyMode: PrivacyMode;
  accent?: string;
  dark?: boolean;
}) {
  const safeText = maskQuoteForPrivacy(line.text, privacyMode);
  const safeAuthor =
    privacyMode === 'anonymous' || privacyMode === 'stats-only'
      ? line.authorName
      : line.authorName;

  return (
    <div
      style={{
        background: dark ? 'rgba(18,18,24,0.88)' : 'rgba(255,255,255,0.9)',
        color: dark ? '#F3F0E8' : '#0C0C0F',
        border: `2px solid ${dark ? accent : '#0C0C0F'}`,
        borderRadius: 18,
        padding: '12px 14px',
        boxShadow: dark ? '0 10px 24px rgba(0,0,0,0.35)' : '5px 5px 0 #0C0C0F',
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
            background: accent,
            color: '#0C0C0F',
            fontWeight: 800,
            fontSize: 11,
            padding: '2px 9px',
            borderRadius: 999,
          }}
        >
          {safeAuthor}
        </span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            opacity: 0.65,
          }}
        >
          {line.dateLabel} · {line.timeLabel}
        </span>
      </div>
      <div
        style={{
          fontSize: 13.5,
          lineHeight: 1.4,
          fontWeight: 500,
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
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      style={style}
    >
      {children}
    </motion.div>
  );
}
