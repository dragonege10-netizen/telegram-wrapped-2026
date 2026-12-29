import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  FileJson,
  FolderOpen,
  Image as ImageIcon,
  Lock,
  Plane,
  Play,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  WifiOff,
  AlertTriangle,
  HelpCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type {
  AnalysisConfig,
  ChatAnalyticsResult,
  ParsedChatResult,
  PrivacyMode,
  RelationshipMode,
} from '../../types/wrapped';
import {
  normalizeRawTelegramExport,
  type ParseProgress,
} from '../../parser/telegramParser';
import { runParseInWorker } from '../../workers/analysisClient';
import { buildDemoTelegramExport } from '../../data/demoData';
import { formatNumberRu, stripTrailingEmoji } from '../../utils/formatters';
import { downloadOfflineAppHtml, tryParseWrappedBundle } from '../../share/shareWrapped';

interface SetupScreenProps {
  parsedChat: ParsedChatResult | null;
  config: AnalysisConfig;
  isAnalyzing?: boolean;
  onCancelAnalyze?: () => void;
  onParsed: (parsed: ParsedChatResult, suggestedConfig: AnalysisConfig) => void;
  onLoadedBundle: (analytics: ChatAnalyticsResult) => void;
  onUpdateConfig: (next: AnalysisConfig) => void;
  onProceedToCurate: () => void;
}

const COMMON_TIMEZONES = [
  'Europe/Moscow',
  'Asia/Yekaterinburg',
  'Asia/Novosibirsk',
  'Asia/Almaty',
  'Europe/Minsk',
  'Europe/Kiev',
  'Asia/Tbilisi',
  'Asia/Dubai',
  'Europe/Berlin',
  'Europe/London',
  'UTC',
];

const PRIVACY_OPTIONS: Array<{
  id: PrivacyMode;
  title: string;
  desc: string;
}> = [
  {
    id: 'full',
    title: 'Полная версия',
    desc: 'Имена участников, реальные цитаты и все смешные диалоги.',
  },
  {
    id: 'anonymous',
    title: 'Без имён',
    desc: 'Заменяет имена на «Участник №1» и «Участник №2» (удобно для сторис).',
  },
  {
    id: 'no-quotes',
    title: 'Скрыть личные цитаты',
    desc: 'Показывает всю статистику, графики и номинации без текстов сообщений.',
  },
  {
    id: 'stats-only',
    title: 'Максимум приватности',
    desc: 'Скрывает и имена участников, и личные цитаты.',
  },
];

const RELATIONSHIP_OPTIONS: Array<{
  id: RelationshipMode;
  emoji: string;
  title: string;
  desc: string;
}> = [
  {
    id: 'auto',
    emoji: '✨',
    title: 'Автоопределение',
    desc: 'Подберёт тон сам по переписке',
  },
  {
    id: 'couple',
    emoji: '❤️',
    title: 'Пара / Любовь',
    desc: 'Жена, муж, девушка или парень',
  },
  {
    id: 'friends',
    emoji: '🤝',
    title: 'Брат / Друзья',
    desc: 'Брат, сестра, лучший друг или бро',
  },
  {
    id: 'work',
    emoji: '💼',
    title: 'Коллеги / Дело',
    desc: 'Проекты, созвоны и командный вайб',
  },
];

function readAllFilesFromDataTransfer(dataTransfer: DataTransfer): Promise<File[]> {
  const items = Array.from(dataTransfer.items || []);
  const entries = items
    .map((item) => item.webkitGetAsEntry?.())
    .filter((e): e is FileSystemEntry => Boolean(e));

  if (entries.length === 0) {
    return Promise.resolve(Array.from(dataTransfer.files || []));
  }

  const collected: File[] = [];
  const traverse = (entry: FileSystemEntry, prefix: string): Promise<void> => {
    if (entry.isFile) {
      return new Promise((resolve) => {
        (entry as FileSystemFileEntry).file(
          (file) => {
            try {
              Object.defineProperty(file, 'webkitRelativePath', {
                value: prefix ? `${prefix}/${file.name}` : file.name,
              });
            } catch {
              // Ignore if readonly
            }
            collected.push(file);
            resolve();
          },
          () => resolve()
        );
      });
    }
    if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      return new Promise((resolve) => {
        const readBatch = () => {
          reader.readEntries(
            async (batch) => {
              if (batch.length === 0) {
                resolve();
                return;
              }
              const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
              for (const child of batch) {
                await traverse(child, nextPrefix);
              }
              readBatch();
            },
            () => resolve()
          );
        };
        readBatch();
      });
    }
    return Promise.resolve();
  };

  return Promise.all(entries.map((e) => traverse(e, ''))).then(() => collected);
}

export function SetupScreen({
  parsedChat,
  config,
  isAnalyzing = false,
  onCancelAnalyze,
  onParsed,
  onLoadedBundle,
  onUpdateConfig,
  onProceedToCurate,
}: SetupScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const parseAbortRef = useRef<AbortController | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState<ParseProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const [guideTab, setGuideTab] = useState<'export' | 'share' | 'faq'>('export');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const [offlineMsg, setOfflineMsg] = useState<string | null>(null);

  useEffect(() => {
    const syncOnline = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  const handleDownloadOffline = async () => {
    setDownloadingOffline(true);
    setOfflineMsg(null);
    const ok = await downloadOfflineAppHtml();
    setDownloadingOffline(false);
    setOfflineMsg(
      ok
        ? 'Скачано: откройте telegram-wrapped-2026-offline.html даже без Wi-Fi'
        : 'Доступно на опубликованном сайте или после npm run build'
    );
  };

  const detectedTz =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Moscow';

  const timezoneList = COMMON_TIMEZONES.includes(detectedTz)
    ? COMMON_TIMEZONES
    : [detectedTz, ...COMMON_TIMEZONES];

  const handleFiles = async (files: FileList | File[]) => {
    setError(null);
    setProgress({ stage: 'reading', percent: 6, detail: 'Готовим файлы...' });
    try {
      const fileArr = Array.from(files);
      const bundleFile = fileArr.find((f) => f.name.toLowerCase().endsWith('.tgwrapped'));
      if (bundleFile) {
        const text = await bundleFile.text();
        const loaded = tryParseWrappedBundle(text);
        if (!loaded) {
          throw new Error('Файл .tgwrapped повреждён или имеет неверный формат.');
        }
        setProgress(null);
        onLoadedBundle(loaded);
        return;
      }

      // Also check if a single .json is actually a shared tg-wrapped bundle
      if (fileArr.length === 1 && fileArr[0].name.toLowerCase().endsWith('.json') && fileArr[0].size < 512_000) {
        const maybeText = await fileArr[0].text();
        const loaded = tryParseWrappedBundle(maybeText);
        if (loaded) {
          setProgress(null);
          onLoadedBundle(loaded);
          return;
        }
      }

      parseAbortRef.current?.abort();
      const controller = new AbortController();
      parseAbortRef.current = controller;
      const tz = config.timezone || detectedTz;
      const result = await runParseInWorker(files, tz, setProgress, controller.signal);
      parseAbortRef.current = null;
      const pA = result.participants[0] || { id: 'a', rawName: 'Участник 1', messageCount: 0 };
      const pB = result.participants[1] || { id: 'b', rawName: 'Участник 2', messageCount: 0 };

      // Auto-detect date bounds in 2026 (or fallback to chat range)
      const msgs2026 = result.messages.filter((m) => m.year === 2026);
      const minDate =
        msgs2026.length > 0
          ? '2026-01-01'
          : result.messages[0]?.dateKey || '2026-01-01';
      const maxDate =
        msgs2026.length > 0
          ? msgs2026[msgs2026.length - 1].dateKey
          : result.messages[result.messages.length - 1]?.dateKey || '2026-12-31';

      onParsed(result, {
        personAId: pA.id,
        personBId: pB.id,
        personAName: stripTrailingEmoji(pA.rawName),
        personBName: stripTrailingEmoji(pB.rawName),
        startDate: minDate,
        endDate: maxDate,
        timezone: tz,
        privacyMode: config.privacyMode || 'full',
        relationshipMode: config.relationshipMode || 'auto',
      });
      setShowGuide(false);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Не удалось прочитать файл.');
    }
  };

  const handleDemoMode = async () => {
    setError(null);
    setProgress({ stage: 'parsing', percent: 50, detail: 'Генерируем демо-переписку 2026...' });
    try {
      const rawDemo = buildDemoTelegramExport();
      const tz = config.timezone || detectedTz;
      const result = await normalizeRawTelegramExport(rawDemo, tz, 'demo', setProgress);
      const pA = result.participants[0];
      const pB = result.participants[1];
      onParsed(result, {
        personAId: pA.id,
        personBId: pB.id,
        personAName: stripTrailingEmoji(pA.rawName),
        personBName: stripTrailingEmoji(pB.rawName),
        startDate: '2026-01-01',
        endDate: '2026-12-21',
        timezone: tz,
        privacyMode: config.privacyMode || 'full',
        relationshipMode: config.relationshipMode || 'auto',
      });
      setShowGuide(false);
      setProgress(null);
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Ошибка демо-режима.');
    }
  };

  return (
    <div
      className="poster-grain"
      style={{
        minHeight: '100vh',
        background: '#0C0C0F',
        color: '#F3F0E8',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Op-art corner decorative rings */}
      <svg
        viewBox="0 0 320 320"
        style={{
          position: 'absolute',
          top: -90,
          right: -90,
          width: 340,
          height: 340,
          opacity: 0.14,
          pointerEvents: 'none',
        }}
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <circle
            key={i}
            cx="160"
            cy="160"
            r={24 + i * 12}
            fill="none"
            stroke="#CCFF00"
            strokeWidth="4"
          />
        ))}
      </svg>

      <div
        style={{
          maxWidth: 960,
          margin: '0 auto',
          padding: '28px 16px 64px',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 28,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: '#CCFF00',
                color: '#0C0C0F',
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 900,
                fontSize: 16,
              }}
            >
              26
            </div>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: 15,
                letterSpacing: '-0.02em',
              }}
            >
              TELEGRAM WRAPPED
            </span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: !isOnline ? 'rgba(30,255,150,0.18)' : 'rgba(30,255,150,0.1)',
              border: !isOnline
                ? '1px solid rgba(30,255,150,0.65)'
                : '1px solid rgba(30,255,150,0.32)',
              color: '#1EFF96',
              padding: '6px 12px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {!isOnline ? <WifiOff size={14} /> : <ShieldCheck size={14} />}
            {!isOnline
              ? 'Офлайн / Авиарежим активен · передача данных невозможна ✓'
              : 'Без сервера · 100% локально в браузере (можно в авиарежиме)'}
          </div>
        </div>

        {/* Hero */}
        <div style={{ marginBottom: 32 }}>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(34px, 6.8vw, 66px)',
              lineHeight: 0.98,
              letterSpacing: '-0.03em',
              margin: '0 0 16px',
              fontWeight: 900,
            }}
          >
            ВАШ ГОД В{' '}
            <span
              className="block-label"
              style={{ background: '#CCFF00', color: '#0C0C0F', borderRadius: 10 }}
            >
              ПЕРЕПИСКЕ
            </span>
            <br />
            КАК ГЛАВНОЕ ШОУ 2026
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: 'clamp(15px, 2vw, 18px)',
              lineHeight: 1.5,
              color: 'rgba(243,240,232,0.75)',
              maxWidth: 680,
            }}
          >
            Превратите экспорт диалога из Telegram Desktop в интерактивные постеры Stories:
            смешные диалоги, внутренние мемы, опечатки, ночные разговоры, персональные номинации и
            карточки 1080×1920 для отправки близкому человеку.
          </p>
        </div>

        {/* Dropzone + Demo CTA */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setIsDragging(false);
            const droppedFiles = await readAllFilesFromDataTransfer(e.dataTransfer);
            if (droppedFiles.length) {
              void handleFiles(droppedFiles);
            }
          }}
          style={{
            background: isDragging ? 'rgba(204,255,0,0.1)' : '#15151C',
            border: isDragging
              ? '2px solid #CCFF00'
              : '2px dashed rgba(255,255,255,0.22)',
            borderRadius: 26,
            padding: '28px 22px',
            marginBottom: 20,
            transition: 'all 0.2s ease',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.zip,.tgwrapped,application/json,application/zip"
            style={{ display: 'none' }}
            onChange={(e) => {
              if (e.target.files?.length) void handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={folderInputRef}
            type="file"
            webkitdirectory=""
            style={{ display: 'none' }}
            onChange={(e) => {
              if (e.target.files?.length) void handleFiles(e.target.files);
              e.target.value = '';
            }}
          />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 14,
            }}
          >
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 18,
                background: 'rgba(204,255,0,0.14)',
                border: '1px solid rgba(204,255,0,0.4)',
                display: 'grid',
                placeItems: 'center',
                color: '#CCFF00',
              }}
            >
              <Upload size={26} />
            </div>

            <div>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 20,
                  fontWeight: 800,
                  marginBottom: 6,
                }}
              >
                Перетащите сюда result.json или ZIP-архив
              </div>
              <div style={{ fontSize: 14, color: 'rgba(243,240,232,0.65)' }}>
                Поддерживаются экспорты Telegram Desktop (JSON, ZIP, папка ChatExport) или готовый файл
                от друга (.tgwrapped)
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 10,
                marginTop: 4,
              }}
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: '#CCFF00',
                  color: '#0C0C0F',
                  border: 'none',
                  padding: '13px 22px',
                  borderRadius: 999,
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                <FileJson size={17} />
                Выбрать JSON или ZIP
              </button>

              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'rgba(255,255,255,0.09)',
                  color: '#F3F0E8',
                  border: '1px solid rgba(255,255,255,0.18)',
                  padding: '13px 20px',
                  borderRadius: 999,
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                <FolderOpen size={17} />
                Выбрать папку ChatExport
              </button>

              <button
                type="button"
                onClick={() => void handleDemoMode()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'rgba(0,196,255,0.14)',
                  color: '#00C4FF',
                  border: '1px solid rgba(0,196,255,0.4)',
                  padding: '13px 20px',
                  borderRadius: 999,
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                <Sparkles size={17} />
                Демо-режим (пример 2026)
              </button>
            </div>
          </div>

          {/* Progress indicator with Cancel */}
          {progress && (
            <div style={{ marginTop: 20 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  fontSize: 13,
                  marginBottom: 6,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <span>{progress.detail}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span>{progress.percent}%</span>
                  <button
                    type="button"
                    onClick={() => {
                      parseAbortRef.current?.abort();
                      parseAbortRef.current = null;
                      setProgress(null);
                    }}
                    style={{
                      background: 'rgba(255,46,23,0.16)',
                      border: '1px solid rgba(255,46,23,0.45)',
                      color: '#FFD7D2',
                      borderRadius: 999,
                      padding: '2px 9px',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Отменить
                  </button>
                </div>
              </div>
              <div
                style={{
                  height: 8,
                  background: 'rgba(255,255,255,0.1)',
                  borderRadius: 999,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${progress.percent}%`,
                    height: '100%',
                    background: '#CCFF00',
                    transition: 'width 0.15s ease',
                  }}
                />
              </div>
            </div>
          )}

          {/* Error banner */}
          {error && (
            <div
              role="alert"
              style={{
                marginTop: 18,
                background: 'rgba(255,46,23,0.14)',
                border: '1px solid rgba(255,46,23,0.5)',
                color: '#FFD7D2',
                borderRadius: 14,
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 14,
              }}
            >
              <AlertTriangle size={18} color="#FF2E17" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Verifiable Privacy & Airplane Mode Trust Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 10,
            marginBottom: 20,
          }}
        >
          <div
            style={{
              background: !isOnline ? 'rgba(30,255,150,0.1)' : '#14141B',
              border: !isOnline
                ? '1px solid rgba(30,255,150,0.45)'
                : '1px solid rgba(255,255,255,0.12)',
              borderRadius: 18,
              padding: '13px 15px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                fontSize: 12.5,
                fontWeight: 800,
                color: !isOnline ? '#1EFF96' : '#CCFF00',
                marginBottom: 5,
              }}
            >
              <Plane size={14} />
              <span>
                {!isOnline
                  ? 'Интернет отключён — проверка пройдена ✓'
                  : 'Лайфхак: проверьте в авиарежиме'}
              </span>
            </div>
            <div style={{ fontSize: 12, lineHeight: 1.45, color: 'rgba(243,240,232,0.74)' }}>
              {!isOnline
                ? 'Сейчас сеть выключена, а сайт продолжает работать. Ваша переписка физически не может никуда уйти.'
                : 'Откройте страницу, выключите Wi‑Fi или включите авиарежим, и только потом загрузите JSON — всё сработает без сети.'}
            </div>
          </div>

          <div
            style={{
              background: '#14141B',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 18,
              padding: '13px 15px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                fontSize: 12.5,
                fontWeight: 800,
                color: '#00C4FF',
                marginBottom: 5,
              }}
            >
              <Lock size={14} />
              <span>Без входа в Telegram и без ботов</span>
            </div>
            <div style={{ fontSize: 12, lineHeight: 1.45, color: 'rgba(243,240,232,0.74)' }}>
              Не нужны пароль, СМС‑код или доступ к аккаунту. Сайт работает как статика на GitHub Pages со строгой политикой CSP без базы данных и трекеров.
            </div>
          </div>

          <div
            style={{
              background: '#14141B',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 18,
              padding: '13px 15px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  fontSize: 12.5,
                  fontWeight: 800,
                  color: '#FF2B8E',
                  marginBottom: 5,
                }}
              >
                <Code2 size={14} />
                <span>Открытый код и офлайн-файл</span>
              </div>
              <div style={{ fontSize: 12, lineHeight: 1.42, color: 'rgba(243,240,232,0.74)' }}>
                {offlineMsg || 'Можно скачать всю программу 1 HTML‑файлом и открыть локально без интернета.'}
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
                <button
                  type="button"
                  onClick={() => void handleDownloadOffline()}
                  disabled={downloadingOffline}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    background: 'rgba(204,255,0,0.14)',
                    border: '1px solid rgba(204,255,0,0.42)',
                    color: '#CCFF00',
                    borderRadius: 999,
                    padding: '6px 11px',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: downloadingOffline ? 'wait' : 'pointer',
                  }}
                >
                  <Download size={12} />
                  {downloadingOffline ? 'Готовим…' : 'Скачать 1 файлом (.html)'}
                </button>
              )}
              <a
                href="https://github.com/dragonege10-netizen/telegram-wrapped-2026"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  color: '#F3F0E8',
                  borderRadius: 999,
                  padding: '6px 11px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={12} />
                Код на GitHub
              </a>
            </div>
          </div>
        </div>

        {/* Full step-by-step guide (open by default on initial screen, collapsible anytime) */}
        <div style={{ marginBottom: 24 }}>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              background: '#15151C',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: showGuide ? '18px 18px 0 0' : 18,
              color: '#F3F0E8',
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 800,
              padding: '14px 18px',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, textAlign: 'left' }}>
              <HelpCircle size={17} color="#CCFF00" />
              <span>Подробная инструкция: как выгрузить чат и поделиться с близким</span>
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: 'var(--font-mono)',
                fontSize: 11.5,
                color: '#CCFF00',
                flexShrink: 0,
              }}
            >
              {showGuide ? 'Свернуть' : 'Открыть'}
              {showGuide ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </span>
          </button>

          {showGuide && (
            <div
              style={{
                background: '#13131A',
                border: '1px solid rgba(255,255,255,0.14)',
                borderTop: 'none',
                borderRadius: '0 0 18px 18px',
                padding: '18px',
                color: '#F3F0E8',
              }}
            >
              {/* Guide section tabs */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 18,
                }}
              >
                {[
                  { id: 'export' as const, label: '1. Экспорт из Telegram' },
                  { id: 'share' as const, label: '2. Как отправить другу' },
                  { id: 'faq' as const, label: '3. Частые вопросы и приватность' },
                ].map((tab) => {
                  const active = guideTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setGuideTab(tab.id)}
                      style={{
                        background: active ? '#CCFF00' : 'rgba(255,255,255,0.06)',
                        color: active ? '#0C0C0F' : 'rgba(243,240,232,0.82)',
                        border: active
                          ? '1px solid #CCFF00'
                          : '1px solid rgba(255,255,255,0.14)',
                        borderRadius: 999,
                        padding: '8px 14px',
                        fontSize: 12.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {guideTab === 'export' && (
                <div style={{ display: 'grid', gap: 14 }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      background: 'rgba(0,196,255,0.08)',
                      border: '1px solid rgba(0,196,255,0.35)',
                      borderRadius: 14,
                      padding: '10px 14px',
                    }}
                  >
                    <div style={{ fontSize: 12.5, lineHeight: 1.45, color: 'rgba(243,240,232,0.88)', flex: '1 1 260px' }}>
                      Нужна именно версия <strong style={{ color: '#00C4FF' }}>Telegram Desktop</strong> (Windows / macOS / Linux) —
                      в мобильном приложении и в версии «Telegram» из Mac App Store нужного экспорта в JSON нет.
                    </div>
                    <a
                      href="https://desktop.telegram.org/"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: '#00C4FF',
                        color: '#0C0C0F',
                        borderRadius: 999,
                        padding: '8px 14px',
                        fontWeight: 800,
                        fontSize: 12.5,
                        textDecoration: 'none',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <ExternalLink size={14} />
                      Скачать Telegram Desktop
                    </a>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                      gap: 10,
                    }}
                  >
                    {[
                      {
                        step: '01',
                        accent: '#CCFF00',
                        title: 'Откройте Telegram Desktop',
                        text: 'Скачайте версию с desktop.telegram.org (для Windows или macOS), войдите и откройте нужный личный чат.',
                      },
                      {
                        step: '02',
                        accent: '#00C4FF',
                        title: 'Экспорт истории чата',
                        text: 'Нажмите ⋮ (три точки в правом верхнем углу чата) → «Экспорт истории чата» (Export chat history).',
                      },
                      {
                        step: '03',
                        accent: '#FF2B8E',
                        title: 'Переключите формат на JSON',
                        text: 'В самом низу окна нажмите «Формат» и выберите «Машиночитаемый JSON» (Machine-readable JSON) вместо HTML — это главный шаг.',
                      },
                      {
                        step: '04',
                        accent: '#1EFF96',
                        title: 'Загрузите и проверьте',
                        text: 'Перетащите сюда result.json, .zip или папку ChatExport. Перед запуском вы сможете отредактировать или скрыть любые цитаты.',
                      },
                    ].map((card) => (
                      <div
                        key={card.step}
                        style={{
                          background: 'rgba(255,255,255,0.035)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: 16,
                          padding: 14,
                        }}
                      >
                        <div
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 11,
                            fontWeight: 800,
                            color: card.accent,
                            marginBottom: 6,
                          }}
                        >
                          ШАГ {card.step}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 6 }}>
                          {card.title}
                        </div>
                        <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'rgba(243,240,232,0.75)' }}>
                          {card.text}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Two export modes comparison */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        background: 'rgba(204,255,0,0.07)',
                        border: '1px solid rgba(204,255,0,0.32)',
                        borderRadius: 16,
                        padding: 14,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontWeight: 800,
                          fontSize: 13.5,
                          color: '#CCFF00',
                          marginBottom: 6,
                        }}
                      >
                        <FileJson size={16} />
                        <span>Быстрый способ (только result.json, ~10 сек)</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: 'rgba(243,240,232,0.82)' }}>
                        Снимите галочки с фото, видео, голосовых и файлов. Экспорт займёт несколько секунд, а{' '}
                        <strong>вся статистика</strong> (сообщения, слова, ночные часы, эмодзи, реакции, количество и
                        длительность голосовых/кружочков) всё равно сохранится в <code>result.json</code>.
                      </p>
                    </div>

                    <div
                      style={{
                        background: 'rgba(0,196,255,0.07)',
                        border: '1px solid rgba(0,196,255,0.32)',
                        borderRadius: 16,
                        padding: 14,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontWeight: 800,
                          fontSize: 13.5,
                          color: '#00C4FF',
                          marginBottom: 6,
                        }}
                      >
                        <ImageIcon size={16} />
                        <span>С живыми фото, кружочками и голосом</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: 'rgba(243,240,232,0.82)' }}>
                        Оставьте галочки на «Фотографии», «Стикеры», «Видеосообщения» и «Голосовые» (удобно ограничить
                        дату с <strong>01.01.2026</strong>). Затем нажмите{' '}
                        <strong>«Выбрать папку ChatExport»</strong> — в историях появятся реальные фото, стикеры,
                        кружочки и аудиоплеер.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {guideTab === 'share' && (
                <div style={{ display: 'grid', gap: 10 }}>
                  {[
                    {
                      badge: 'ЛУЧШЕЕ ДЛЯ IPHONE И ANDROID',
                      color: '#CCFF00',
                      icon: <Share2 size={16} color="#CCFF00" />,
                      title: 'Файл .tgwrapped для открытия прямо на этом сайте',
                      text: 'В конце просмотра нажмите «Поделиться» → «Скачать файл .tgwrapped» и отправьте его другу в Telegram. Друг открывает этот сайт на телефоне и загружает файл .tgwrapped — откроются готовые Stories (с превью фото и цитат, без вашей полной переписки).',
                    },
                    {
                      badge: 'АВТОНОМНАЯ ОТКРЫТКА',
                      color: '#00C4FF',
                      icon: <Smartphone size={16} color="#00C4FF" />,
                      title: 'Интерактивный файл (.html) одним сообщением',
                      text: 'Нажмите «Скачать интерактивную открытку (.html)». Получится одна самодостаточная веб-страница (~600 КБ): на компьютере и в Chrome на Android она открывается в 1 клик прямо из Telegram даже без интернета.',
                    },
                    {
                      badge: 'ДЛЯ СТОРИС И ПЕЧАТИ',
                      color: '#FF2B8E',
                      icon: <CheckCircle2 size={16} color="#FF2B8E" />,
                      title: 'Постеры 1080×1920 в PNG или сразу всё в ZIP',
                      text: 'На любом слайде нажмите «PNG», чтобы сохранить вертикальную карточку в HD 1080×1920, кнопку «Итоги» для общей финальной карточки или «Скачать все карточки в ZIP» внутри меню «Поделиться».',
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      style={{
                        background: 'rgba(255,255,255,0.035)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 16,
                        padding: 14,
                      }}
                    >
                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 10.5,
                          fontWeight: 800,
                          color: item.color,
                          marginBottom: 5,
                        }}
                      >
                        {item.badge}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 14, marginBottom: 5 }}>
                        {item.icon}
                        <span>{item.title}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: 'rgba(243,240,232,0.78)' }}>
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {guideTab === 'faq' && (
                <div style={{ display: 'grid', gap: 10 }}>
                  {[
                    {
                      q: 'Мои сообщения куда-то отправляются или сохраняются?',
                      a: 'Нет. Весь анализ текста, поиск мемов, расчёт графиков и рендеринг PNG происходят 100% локально в браузере, без сервера, базы данных и внешних AI API. Это легко проверить самому: включите авиарежим перед загрузкой файла или скачайте сайт одним офлайн-файлом (.html). Исходный код открыт на GitHub, а в продакшене включён строгий Content-Security-Policy.',
                    },
                    {
                      q: 'Можно ли сделать с телефона или в обычном Telegram для Mac?',
                      a: 'Нет, экспорт в JSON есть только в Telegram Desktop (скачивается с desktop.telegram.org). Достаточно один раз выгрузить result.json или .zip на компьютере, переслать себе в «Избранное» и дальше открыть этот сайт с телефона на iPhone или Android.',
                    },
                    {
                      q: 'Подходит ли только для пары, или для друга/брата/коллег тоже?',
                      a: 'Универсально: после загрузки файла выберите режим «Пара / Любовь», «Брат / Друзья», «Коллеги / Дело» или «Автоопределение» — приложение подстроит тон текста, акценты и финальные номинации.',
                    },
                    {
                      q: 'Что делать, если алгоритм вытащил лишнюю шутку или личную фразу?',
                      a: 'На следующем экране перед запуском Stories есть редактор моментов: любую цитату можно поправить, отключить или заменить своей. А в плеере всегда доступна кнопка «Приватность» (скрывает имена или все тексты сообщений).',
                    },
                  ].map((item) => (
                    <div
                      key={item.q}
                      style={{
                        background: 'rgba(255,255,255,0.035)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 16,
                        padding: 14,
                      }}
                    >
                      <div style={{ fontWeight: 800, fontSize: 13.5, color: '#CCFF00', marginBottom: 5 }}>
                        {item.q}
                      </div>
                      <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'rgba(243,240,232,0.8)' }}>
                        {item.a}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Configuration panel after parsing */}
        {parsedChat && (
          <div
            style={{
              background: '#15151D',
              border: '1px solid rgba(204,255,0,0.45)',
              borderRadius: 24,
              padding: 24,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 20,
                paddingBottom: 16,
                borderBottom: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    color: '#CCFF00',
                    marginBottom: 4,
                  }}
                >
                  {parsedChat.sourceKind === 'demo' ? 'ДЕМО-ДАННЫЕ ЗАГРУЖЕНЫ' : 'АРХИВ ЗАГРУЖЕН'}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800 }}>
                  {parsedChat.chatName}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: '#00C4FF' }}>
                  {formatNumberRu(parsedChat.messages.length)} сообщений в файле
                </div>
                {parsedChat.hasMediaFiles && (
                  <div style={{ fontSize: 12, color: '#1EFF96', fontWeight: 700, marginTop: 2 }}>
                    Живые фото, стикеры и кружочки подключены ✓
                  </div>
                )}
              </div>
            </div>

            {parsedChat.warnings.length > 0 && (
              <div
                style={{
                  background: 'rgba(255,230,0,0.1)',
                  border: '1px solid rgba(255,230,0,0.35)',
                  borderRadius: 12,
                  padding: '10px 14px',
                  fontSize: 13,
                  color: '#FFF3A1',
                  marginBottom: 18,
                }}
              >
                {parsedChat.warnings.map((w, idx) => (
                  <div key={idx}>{w}</div>
                ))}
              </div>
            )}

            {/* Participants & Names */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 10,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: 12, color: 'rgba(243,240,232,0.65)' }}>
                Укажите ваши имена (так они будут показаны на всех карточках):
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateConfig({
                    ...config,
                    personAId: config.personBId,
                    personBId: config.personAId,
                    personAName: config.personBName,
                    personBName: config.personAName,
                  })
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  color: '#F3F0E8',
                  padding: '6px 12px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <ArrowLeftRight size={13} />
                Поменять местами
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: 16,
                marginBottom: 20,
              }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 12,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'rgba(243,240,232,0.65)',
                    marginBottom: 6,
                  }}
                >
                  Ваше имя (Автор 1)
                </label>
                {parsedChat.participants.length > 2 && (
                  <select
                    value={config.personAId}
                    onChange={(e) => {
                      const found = parsedChat.participants.find((p) => p.id === e.target.value);
                      onUpdateConfig({
                        ...config,
                        personAId: e.target.value,
                        personAName: found ? stripTrailingEmoji(found.rawName) : config.personAName,
                      });
                    }}
                    style={{
                      width: '100%',
                      background: '#0D0D10',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: 10,
                      padding: '10px 12px',
                      color: '#F3F0E8',
                      marginBottom: 8,
                    }}
                  >
                    {parsedChat.participants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.rawName} ({formatNumberRu(p.messageCount)})
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={config.personAName}
                  onChange={(e) => onUpdateConfig({ ...config, personAName: e.target.value })}
                  placeholder="Имя первого участника"
                  style={{
                    width: '100%',
                    background: '#0D0D10',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: 10,
                    padding: '11px 14px',
                    color: '#F3F0E8',
                    fontSize: 15,
                    fontWeight: 600,
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 12,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'rgba(243,240,232,0.65)',
                    marginBottom: 6,
                  }}
                >
                  Имя собеседника (Автор 2)
                </label>
                {parsedChat.participants.length > 2 && (
                  <select
                    value={config.personBId}
                    onChange={(e) => {
                      const found = parsedChat.participants.find((p) => p.id === e.target.value);
                      onUpdateConfig({
                        ...config,
                        personBId: e.target.value,
                        personBName: found ? stripTrailingEmoji(found.rawName) : config.personBName,
                      });
                    }}
                    style={{
                      width: '100%',
                      background: '#0D0D10',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: 10,
                      padding: '10px 12px',
                      color: '#F3F0E8',
                      marginBottom: 8,
                    }}
                  >
                    {parsedChat.participants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.rawName} ({formatNumberRu(p.messageCount)})
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  value={config.personBName}
                  onChange={(e) => onUpdateConfig({ ...config, personBName: e.target.value })}
                  placeholder="Имя второго участника"
                  style={{
                    width: '100%',
                    background: '#0D0D10',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: 10,
                    padding: '11px 14px',
                    color: '#F3F0E8',
                    fontSize: 15,
                    fontWeight: 600,
                  }}
                />
              </div>
            </div>

            {/* Period + Timezone */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: 14,
                marginBottom: 22,
              }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'rgba(243,240,232,0.65)',
                    marginBottom: 6,
                  }}
                >
                  Начало периода
                </label>
                <input
                  type="date"
                  value={config.startDate}
                  onChange={(e) => onUpdateConfig({ ...config, startDate: e.target.value })}
                  style={{
                    width: '100%',
                    background: '#0D0D10',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    color: '#F3F0E8',
                    fontSize: 14,
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'rgba(243,240,232,0.65)',
                    marginBottom: 6,
                  }}
                >
                  Конец периода
                </label>
                <input
                  type="date"
                  value={config.endDate}
                  onChange={(e) => onUpdateConfig({ ...config, endDate: e.target.value })}
                  style={{
                    width: '100%',
                    background: '#0D0D10',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    color: '#F3F0E8',
                    fontSize: 14,
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'rgba(243,240,232,0.65)',
                    marginBottom: 6,
                  }}
                >
                  Часовой пояс
                </label>
                <select
                  value={config.timezone}
                  onChange={(e) => onUpdateConfig({ ...config, timezone: e.target.value })}
                  style={{
                    width: '100%',
                    background: '#0D0D10',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    color: '#F3F0E8',
                    fontSize: 14,
                  }}
                >
                  {timezoneList.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Relationship Mode */}
            <div style={{ marginBottom: 22 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'rgba(243,240,232,0.65)',
                  marginBottom: 10,
                }}
              >
                Кто вы друг другу? (тон истории)
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                  gap: 10,
                }}
              >
                {RELATIONSHIP_OPTIONS.map((opt) => {
                  const active = (config.relationshipMode || 'auto') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, relationshipMode: opt.id })}
                      style={{
                        textAlign: 'left',
                        background: active ? 'rgba(0,196,255,0.14)' : '#0D0D10',
                        border: active
                          ? '1.5px solid #00C4FF'
                          : '1px solid rgba(255,255,255,0.14)',
                        borderRadius: 14,
                        padding: '10px 12px',
                        cursor: 'pointer',
                        color: '#F3F0E8',
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 13.5,
                          color: active ? '#00C4FF' : '#F3F0E8',
                          marginBottom: 3,
                        }}
                      >
                        {opt.emoji} {opt.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'rgba(243,240,232,0.65)' }}>
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Privacy Mode */}
            <div style={{ marginBottom: 24 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'rgba(243,240,232,0.65)',
                  marginBottom: 10,
                }}
              >
                <Lock size={13} />
                Степень приватности
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 10,
                }}
              >
                {PRIVACY_OPTIONS.map((opt) => {
                  const active = config.privacyMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, privacyMode: opt.id })}
                      style={{
                        textAlign: 'left',
                        background: active ? 'rgba(204,255,0,0.12)' : '#0D0D10',
                        border: active
                          ? '1.5px solid #CCFF00'
                          : '1px solid rgba(255,255,255,0.14)',
                        borderRadius: 14,
                        padding: '12px 14px',
                        cursor: 'pointer',
                        color: '#F3F0E8',
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: active ? '#CCFF00' : '#F3F0E8',
                          marginBottom: 4,
                        }}
                      >
                        {opt.title}
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(243,240,232,0.65)', lineHeight: 1.4 }}>
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={onProceedToCurate}
                style={{
                  flex: '1 1 260px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  background: '#CCFF00',
                  color: '#0C0C0F',
                  border: 'none',
                  borderRadius: 16,
                  padding: '16px 24px',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: 16,
                  cursor: isAnalyzing ? 'wait' : 'pointer',
                  opacity: isAnalyzing ? 0.78 : 1,
                }}
              >
                <Play size={18} fill="#0C0C0F" />
                {isAnalyzing
                  ? 'Анализируем переписку...'
                  : 'Запустить анализ и проверить моменты'}
              </button>
              {isAnalyzing && onCancelAnalyze && (
                <button
                  type="button"
                  onClick={onCancelAnalyze}
                  style={{
                    background: 'rgba(255,46,23,0.16)',
                    border: '1px solid rgba(255,46,23,0.5)',
                    color: '#FFD7D2',
                    borderRadius: 16,
                    padding: '16px 18px',
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  Отменить
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
