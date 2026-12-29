import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileDown,
  HelpCircle,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  ChatAnalyticsResult,
  PrivacyMode,
  StorySlideDescriptor,
} from '../../types/wrapped';
import { buildStorySlides } from '../../story/buildStorySlides';
import { SlideRenderer } from '../slides/SlideRenderer';
import {
  downloadPngZipBundle,
  exportPosterNodeToPng,
  renderPosterNodeToPngBytes,
} from '../../exporter/exportCardPng';
import {
  createShortOrHashShareUrl,
  downloadStandaloneHtml,
  downloadWrappedBundleFile,
  getSharePayloadSummary,
} from '../../share/shareWrapped';

interface StoryPlayerProps {
  analytics: ChatAnalyticsResult;
  isSharedView?: boolean;
  onChangePrivacyMode: (mode: PrivacyMode) => void;
  onBackToCurator: () => void;
}

export function StoryPlayer({
  analytics,
  isSharedView = false,
  onChangePrivacyMode,
  onBackToCurator,
}: StoryPlayerProps) {
  const [storyMode, setStoryMode] = useState<'full' | 'short'>('full');
  const slides = useMemo(() => buildStorySlides(analytics, storyMode), [analytics, storyMode]);
  const shareSummary = useMemo(() => getSharePayloadSummary(analytics), [analytics]);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMethodModal, setShowMethodModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [htmlShareStatus, setHtmlShareStatus] = useState<string | null>(null);
  const [customShareBase, setCustomShareBase] = useState('');
  const [exportTargetSlide, setExportTargetSlide] = useState<StorySlideDescriptor | null>(null);
  const [exportZipIndex, setExportZipIndex] = useState<number | null>(null);
  const exportZipFilesRef = useRef<Record<string, Uint8Array>>({});
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [forceReducedMotion, setForceReducedMotion] = useState(false);

  const systemReducedMotion = useReducedMotion();
  const reducedMotion = Boolean(systemReducedMotion || forceReducedMotion);

  const containerRef = useRef<HTMLDivElement>(null);
  const exportNodeRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const safeIndex = Math.min(index, slides.length - 1);
  const currentSlide = slides[safeIndex];
  const summarySlide = slides[slides.length - 1];

  const goTo = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= slides.length) return;
      setDirection(nextIdx >= safeIndex ? 1 : -1);
      setIndex(nextIdx);
    },
    [safeIndex, slides.length]
  );

  const goNext = useCallback(() => {
    if (safeIndex < slides.length - 1) goTo(safeIndex + 1);
  }, [safeIndex, slides.length, goTo]);

  const goPrev = useCallback(() => {
    if (safeIndex > 0) goTo(safeIndex - 1);
  }, [safeIndex, goTo]);

  const restart = useCallback(() => {
    setDirection(-1);
    setIndex(0);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen is blocked by browser
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showMethodModal || showShareModal) {
        if (e.key === 'Escape') {
          setShowMethodModal(false);
          setShowShareModal(false);
        }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key.toLowerCase() === 'r') {
        restart();
      } else if (e.key.toLowerCase() === 'f') {
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, restart, showMethodModal, showShareModal, toggleFullscreen]);

  const triggerExportPng = async (slide: StorySlideDescriptor) => {
    if (exportStatus) return;
    setExportStatus('Готовим 1080×1920...');
    setExportTargetSlide(slide);
  };

  useEffect(() => {
    if (exportZipIndex !== null) return;
    if (!exportTargetSlide || !exportNodeRef.current) return;
    let cancelled = false;
    const run = async () => {
      try {
        await exportPosterNodeToPng(
          exportNodeRef.current!,
          `telegram-wrapped-2026-${exportTargetSlide.id}.png`
        );
        if (!cancelled) {
          setExportStatus('PNG сохранён ✓');
          setTimeout(() => setExportStatus(null), 2200);
        }
      } catch {
        if (!cancelled) {
          setExportStatus('Ошибка экспорта');
          setTimeout(() => setExportStatus(null), 2500);
        }
      } finally {
        if (!cancelled) setExportTargetSlide(null);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [exportTargetSlide, exportZipIndex]);

  useEffect(() => {
    if (exportZipIndex === null || !exportTargetSlide || !exportNodeRef.current) return;
    let cancelled = false;
    const runStep = async () => {
      try {
        const bytes = await renderPosterNodeToPngBytes(exportNodeRef.current!);
        if (cancelled) return;
        const num = String(exportZipIndex + 1).padStart(2, '0');
        exportZipFilesRef.current[`${num}-${exportTargetSlide.id}.png`] = bytes;

        const nextIdx = exportZipIndex + 1;
        if (nextIdx < slides.length) {
          setExportStatus(`ZIP ${nextIdx + 1}/${slides.length}...`);
          setExportZipIndex(nextIdx);
          setExportTargetSlide(slides[nextIdx]);
        } else {
          const slugA = analytics.personA.shortName.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-');
          const slugB = analytics.personB.shortName.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-');
          downloadPngZipBundle(
            exportZipFilesRef.current,
            `telegram-wrapped-2026-${slugA}-${slugB}.zip`
          );
          exportZipFilesRef.current = {};
          setExportZipIndex(null);
          setExportTargetSlide(null);
          setExportStatus('ZIP сохранён ✓');
          setTimeout(() => setExportStatus(null), 2600);
        }
      } catch {
        if (!cancelled) {
          exportZipFilesRef.current = {};
          setExportZipIndex(null);
          setExportTargetSlide(null);
          setExportStatus('Ошибка ZIP');
          setTimeout(() => setExportStatus(null), 2500);
        }
      }
    };
    void runStep();
    return () => {
      cancelled = true;
    };
  }, [exportZipIndex, exportTargetSlide, slides, analytics.personA.shortName, analytics.personB.shortName]);

  const startExportAllZip = () => {
    if (exportStatus || slides.length === 0) return;
    exportZipFilesRef.current = {};
    setShowShareModal(false);
    setExportStatus(`ZIP 1/${slides.length}...`);
    setExportZipIndex(0);
    setExportTargetSlide(slides[0]);
  };

  const isPrivateMode = analytics.config.privacyMode !== 'full';

  const handleCyclePrivacy = () => {
    if (analytics.config.privacyMode === 'full') {
      onChangePrivacyMode('stats-only');
    } else {
      onChangePrivacyMode('full');
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    const dt = Date.now() - touchStartRef.current.time;
    touchStartRef.current = null;

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2 && dt < 600) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a') || target.closest('[data-no-tap]')) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.3) goPrev();
    else goNext();
  };

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <div
        ref={containerRef}
        className={reducedMotion ? 'reduced-motion' : ''}
        style={{
          minHeight: '100dvh',
          width: '100%',
          background: '#08080B',
          color: '#F3F0E8',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
          padding: '10px 8px',
        }}
      >
        {/* Dynamic ambient glow matching current slide */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 50% 45%, ${currentSlide.accent}28, transparent 65%)`,
            transition: 'background 0.45s ease',
            pointerEvents: 'none',
          }}
        />

        {/* Top desktop/global toolbar */}
        <div
          style={{
            width: '100%',
            maxWidth: 440,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            marginBottom: 8,
            zIndex: 20,
          }}
        >
          <button
            type="button"
            onClick={onBackToCurator}
            title={isSharedView ? 'Загрузить свой чат' : 'Вернуться к выбору моментов'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(255,255,255,0.09)',
              border: '1px solid rgba(255,255,255,0.16)',
              color: '#F3F0E8',
              padding: '7px 12px',
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={14} />
            {isSharedView ? 'Свой чат' : 'Моменты'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <button
              type="button"
              onClick={() => {
                setStoryMode((m) => (m === 'full' ? 'short' : 'full'));
                setIndex(0);
              }}
              title={
                storyMode === 'full'
                  ? 'Переключить на короткую версию (10–12 экранов)'
                  : 'Вернуть полную историю'
              }
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: storyMode === 'short' ? '#8B6EFF' : 'rgba(255,255,255,0.09)',
                color: storyMode === 'short' ? '#FFFFFF' : '#F3F0E8',
                border: '1px solid rgba(255,255,255,0.16)',
                padding: '7px 9px',
                borderRadius: 999,
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {storyMode === 'short' ? `Блиц (${slides.length})` : `Блиц`}
            </button>

            <button
              type="button"
              onClick={handleCyclePrivacy}
              title="Быстро скрыть имена и личные цитаты"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: isPrivateMode ? '#CCFF00' : 'rgba(255,255,255,0.09)',
                color: isPrivateMode ? '#0C0C0F' : '#F3F0E8',
                border: '1px solid rgba(255,255,255,0.16)',
                padding: '7px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {isPrivateMode ? <EyeOff size={13} /> : <Eye size={13} />}
              {isPrivateMode ? 'Скрыто' : 'Приватность'}
            </button>

            <button
              type="button"
              onClick={() => setForceReducedMotion((v) => !v)}
              title="Уменьшить анимации"
              aria-label="Переключить режим уменьшенного движения"
              style={{
                background: forceReducedMotion ? '#00C4FF' : 'rgba(255,255,255,0.09)',
                color: forceReducedMotion ? '#0C0C0F' : '#F3F0E8',
                border: '1px solid rgba(255,255,255,0.16)',
                width: 32,
                height: 32,
                borderRadius: 999,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <Sparkles size={14} />
            </button>

            <button
              type="button"
              onClick={() => setShowMethodModal(true)}
              title="Методика расчёта"
              aria-label="Методика расчёта"
              style={{
                background: 'rgba(255,255,255,0.09)',
                color: '#F3F0E8',
                border: '1px solid rgba(255,255,255,0.16)',
                width: 32,
                height: 32,
                borderRadius: 999,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <HelpCircle size={14} />
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title="Полноэкранный режим (F)"
              aria-label="Полноэкранный режим"
              style={{
                background: 'rgba(255,255,255,0.09)',
                color: '#F3F0E8',
                border: '1px solid rgba(255,255,255,0.16)',
                width: 32,
                height: 32,
                borderRadius: 999,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </div>

        {/* Story 9:16 Stage */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 405,
            height: 'min(720px, calc(100dvh - 122px))',
            aspectRatio: '9 / 16',
            borderRadius: 26,
            overflow: 'hidden',
            boxShadow: '0 24px 70px rgba(0,0,0,0.65)',
            border: '1px solid rgba(255,255,255,0.14)',
            background: currentSlide.themeBg,
            zIndex: 10,
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onClick={handleStageTap}
        >
          {/* Top segmented progress bars */}
          <div
            data-no-tap
            style={{
              position: 'absolute',
              top: 12,
              left: 12,
              right: 12,
              display: 'flex',
              gap: slides.length > 26 ? 2 : 3,
              zIndex: 30,
            }}
          >
            {slides.map((s, idx) => {
              const isPast = idx < safeIndex;
              const isCurrent = idx === safeIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Экран ${idx + 1}: ${s.eyebrow}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    goTo(idx);
                  }}
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 999,
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    background: isPast
                      ? '#FFFFFF'
                      : isCurrent
                        ? '#CCFF00'
                        : 'rgba(255,255,255,0.3)',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.35)',
                  }}
                />
              );
            })}
          </div>

          {/* Top slide index pill */}
          <div
            style={{
              position: 'absolute',
              top: 24,
              right: 14,
              zIndex: 30,
              fontFamily: 'var(--font-mono)',
              fontSize: 10.5,
              fontWeight: 700,
              background: 'rgba(12,12,15,0.65)',
              color: '#F3F0E8',
              padding: '3px 8px',
              borderRadius: 999,
              backdropFilter: 'blur(6px)',
              pointerEvents: 'none',
            }}
          >
            {safeIndex + 1}/{slides.length}
          </div>

          {/* Animated Slide Content */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentSlide.id}
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 28 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: -direction * 28 }
              }
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              style={{ width: '100%', height: '100%' }}
            >
              <SlideRenderer slide={currentSlide} data={analytics} />
            </motion.div>
          </AnimatePresence>

          {/* Bottom floating hints inside card */}
          <div
            style={{
              position: 'absolute',
              bottom: 11,
              left: 14,
              right: 14,
              zIndex: 30,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              pointerEvents: 'none',
              fontFamily: 'var(--font-mono)',
              fontSize: 9.5,
              fontWeight: 700,
              color: '#F3F0E8',
            }}
          >
            <span
              style={{
                background: 'rgba(12,12,15,0.55)',
                padding: '3px 8px',
                borderRadius: 999,
                backdropFilter: 'blur(4px)',
              }}
            >
              ← ТАП / СВАЙП
            </span>
            <span
              style={{
                background: 'rgba(12,12,15,0.55)',
                padding: '3px 8px',
                borderRadius: 999,
                backdropFilter: 'blur(4px)',
              }}
            >
              ДАЛЕЕ →
            </span>
          </div>
        </div>

        {/* Bottom action & navigation bar */}
        <div
          style={{
            width: '100%',
            maxWidth: 440,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            marginTop: 10,
            zIndex: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              onClick={goPrev}
              disabled={safeIndex === 0}
              aria-label="Предыдущий экран"
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.18)',
                background: 'rgba(255,255,255,0.08)',
                color: '#F3F0E8',
                display: 'grid',
                placeItems: 'center',
                cursor: safeIndex === 0 ? 'not-allowed' : 'pointer',
                opacity: safeIndex === 0 ? 0.35 : 1,
              }}
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              onClick={goNext}
              disabled={safeIndex === slides.length - 1}
              aria-label="Следующий экран"
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.18)',
                background: 'rgba(255,255,255,0.08)',
                color: '#F3F0E8',
                display: 'grid',
                placeItems: 'center',
                cursor: safeIndex === slides.length - 1 ? 'not-allowed' : 'pointer',
                opacity: safeIndex === slides.length - 1 ? 0.35 : 1,
              }}
            >
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              onClick={restart}
              title="Начать просмотр заново (R)"
              aria-label="Начать заново"
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.18)',
                background: 'rgba(255,255,255,0.08)',
                color: '#F3F0E8',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => void triggerExportPng(currentSlide)}
              title="Скачать карточку в PNG 1080×1920"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: '#CCFF00',
                color: '#0C0C0F',
                border: 'none',
                borderRadius: 999,
                padding: '8px 10px',
                fontWeight: 800,
                fontSize: 11.5,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              <Download size={13} />
              {exportStatus || 'PNG'}
            </button>

            <button
              type="button"
              onClick={() => {
                setCopiedLink(null);
                setShowShareModal(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: 'rgba(0,196,255,0.16)',
                color: '#00C4FF',
                border: '1px solid rgba(0,196,255,0.45)',
                borderRadius: 999,
                padding: '8px 10px',
                fontWeight: 700,
                fontSize: 11.5,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              <Send size={12} />
              Поделиться
            </button>

            {currentSlide.kind !== 'summary-poster' && (
              <button
                type="button"
                onClick={() => void triggerExportPng(summarySlide)}
                title="Скачать общую карточку итогов года"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  background: 'rgba(255,230,0,0.16)',
                  color: '#FFE600',
                  border: '1px solid rgba(255,230,0,0.45)',
                  borderRadius: 999,
                  padding: '8px 10px',
                  fontWeight: 700,
                  fontSize: 11.5,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                <Share2 size={12} />
                Итоги
              </button>
            )}
          </div>
        </div>

        {/* Offscreen exact 360x640 -> 1080x1920 PNG Export Stage */}
        {exportTargetSlide && (
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: '-9999px',
              top: 0,
              width: 360,
              height: 640,
              overflow: 'hidden',
              pointerEvents: 'none',
            }}
          >
            <div ref={exportNodeRef} style={{ width: 360, height: 640 }}>
              <SlideRenderer slide={exportTargetSlide} data={analytics} exportMode />
            </div>
          </div>
        )}

        {/* Share with Friend Modal */}
        {showShareModal && (
          <div
            onClick={() => setShowShareModal(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.78)',
              backdropFilter: 'blur(8px)',
              zIndex: 60,
              display: 'grid',
              placeItems: 'center',
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: 460,
                background: '#16161E',
                border: '1px solid rgba(0,196,255,0.35)',
                borderRadius: 22,
                padding: 20,
                color: '#F3F0E8',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                }}
              >
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: 17 }}>
                  Поделиться с другом ({analytics.personB.shortName})
                </strong>
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#F3F0E8',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              <p style={{ margin: '0 0 10px', fontSize: 13.5, lineHeight: 1.45, color: 'rgba(243,240,232,0.78)' }}>
                Вся переписка остаётся у вас. Перед отправкой проверьте, что попадёт в ссылку или файл:
              </p>

              {/* Transparent Share Privacy & Payload Preview */}
              <div
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 12,
                  padding: '10px 12px',
                  fontSize: 12,
                  lineHeight: 1.5,
                  color: 'rgba(243,240,232,0.88)',
                  marginBottom: 14,
                  display: 'grid',
                  gap: 3,
                }}
              >
                <div>
                  • Участники: <strong>{shareSummary.namesPreview}</strong>{' '}
                  {shareSummary.hideNames ? '(имена скрыты)' : '(видимые имена)'}
                </div>
                <div>
                  • Цитаты и моменты:{' '}
                  <strong>
                    {shareSummary.hideQuotes
                      ? 'полностью вырезаны 🔒'
                      : `${shareSummary.momentsCount} сцен (${shareSummary.quotesCount} реплик)`}
                  </strong>
                </div>
                <div>
                  • Фото:{' '}
                  <strong>
                    {shareSummary.photosCount > 0
                      ? `${shareSummary.photosCount} шт. (только в .html / .tgwrapped)`
                      : 'нет'}
                  </strong>
                </div>
                {shareSummary.isLongUrl && (
                  <div style={{ color: '#FFE600', marginTop: 3 }}>
                    ⚠️ Ссылка получится длинной (~{Math.round(shareSummary.estimatedUrlLength / 1000)} КБ) — некоторые мессенджеры её обрезают. Надёжнее отправить открытку (.html) или файл .tgwrapped.
                  </div>
                )}
              </div>

              {(window.location.hostname === '127.0.0.1' ||
                window.location.hostname === 'localhost') && (
                <div
                  style={{
                    background: 'rgba(255,230,0,0.1)',
                    border: '1px solid rgba(255,230,0,0.35)',
                    borderRadius: 12,
                    padding: '10px 12px',
                    fontSize: 12.5,
                    color: '#FFF3A1',
                    marginBottom: 14,
                    lineHeight: 1.4,
                  }}
                >
                  <div style={{ marginBottom: 8 }}>
                    Сейчас страница открыта локально (<code>{window.location.host}</code>). Вставьте
                    публичный адрес (например, <code>https://...trycloudflare.com</code>), чтобы
                    сформировать рабочую ссылку для друга:
                  </div>
                  <input
                    type="url"
                    value={customShareBase}
                    onChange={(e) => {
                      setCopiedLink(null);
                      setCustomShareBase(e.target.value);
                    }}
                    placeholder="https://ваш-публичный-адрес.trycloudflare.com"
                    style={{
                      width: '100%',
                      background: '#0D0D10',
                      border: '1px solid rgba(255,230,0,0.4)',
                      borderRadius: 8,
                      padding: '8px 10px',
                      color: '#F3F0E8',
                      fontSize: 12.5,
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gap: 10 }}>
                <button
                  type="button"
                  onClick={async () => {
                    setHtmlShareStatus('Собираю открытку...');
                    const ok = await downloadStandaloneHtml(analytics);
                    setHtmlShareStatus(
                      ok
                        ? 'Готово! Отправьте .html файл в Telegram — откроется на любом телефоне без ссылок и серверов.'
                        : 'Сначала выполните сборку (npm run build), чтобы создать шаблон.'
                    );
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: '#CCFF00',
                    color: '#0C0C0F',
                    border: 'none',
                    borderRadius: 14,
                    padding: '13px 16px',
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  <Send size={16} />
                  Скачать интерактивную открытку (.html) для Telegram
                </button>

                {htmlShareStatus && (
                  <div
                    style={{
                      background: 'rgba(204,255,0,0.1)',
                      border: '1px solid rgba(204,255,0,0.35)',
                      borderRadius: 10,
                      padding: '8px 10px',
                      fontSize: 12,
                      color: '#E6FF80',
                      lineHeight: 1.4,
                    }}
                  >
                    {htmlShareStatus}
                  </div>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    const cleanBase = customShareBase.trim()
                      ? `${customShareBase.trim().replace(/\/+$/, '')}/`
                      : undefined;
                    const { url } = await createShortOrHashShareUrl(analytics, cleanBase);
                    await navigator.clipboard.writeText(url);
                    setCopiedLink(url);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: copiedLink ? '#1EFF96' : '#00C4FF',
                    color: '#0C0C0F',
                    border: 'none',
                    borderRadius: 14,
                    padding: '12px 16px',
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  {copiedLink ? <Check size={16} /> : <Copy size={16} />}
                  {copiedLink ? 'Короткая ссылка скопирована!' : 'Скопировать короткую ссылку'}
                </button>

                {copiedLink && (
                  <div
                    style={{
                      background: 'rgba(30,255,150,0.1)',
                      border: '1px solid rgba(30,255,150,0.35)',
                      borderRadius: 10,
                      padding: '8px 10px',
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11.5,
                      color: '#1EFF96',
                      wordBreak: 'break-all',
                    }}
                  >
                    {copiedLink}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => downloadWrappedBundleFile(analytics)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: 'rgba(255,255,255,0.09)',
                    color: '#F3F0E8',
                    border: '1px solid rgba(255,255,255,0.18)',
                    borderRadius: 14,
                    padding: '12px 16px',
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: 'pointer',
                  }}
                >
                  <FileDown size={16} />
                  Скачать файл .tgwrapped (для импорта в приложение)
                </button>

                <button
                  type="button"
                  onClick={startExportAllZip}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: 'rgba(255,255,255,0.07)',
                    color: '#FFE600',
                    border: '1px solid rgba(255,230,0,0.35)',
                    borderRadius: 14,
                    padding: '12px 16px',
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: 'pointer',
                  }}
                >
                  <Download size={16} />
                  Скачать все {slides.length} карточек в ZIP (1080×1920)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Transparent Methodology Modal */}
        {showMethodModal && (
          <div
            onClick={() => setShowMethodModal(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(8px)',
              zIndex: 60,
              display: 'grid',
              placeItems: 'center',
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: 460,
                background: '#16161E',
                border: '1px solid rgba(255,255,255,0.18)',
                borderRadius: 22,
                padding: 20,
                color: '#F3F0E8',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                }}
              >
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: 17 }}>
                  Прозрачная методика подсчёта
                </strong>
                <button
                  type="button"
                  onClick={() => setShowMethodModal(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#F3F0E8',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              </div>
              <div style={{ display: 'grid', gap: 10, fontSize: 13, lineHeight: 1.45 }}>
                {Object.entries(analytics.methodologyNotes).map(([k, desc]) => (
                  <div
                    key={k}
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      borderRadius: 12,
                      padding: '9px 12px',
                    }}
                  >
                    {desc}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
