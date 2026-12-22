import { useRef, useState } from 'react';
import {
  ArrowLeftRight,
  FileJson,
  FolderOpen,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Upload,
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
  parseTelegramFileInput,
  type ParseProgress,
} from '../../parser/telegramParser';
import { buildDemoTelegramExport } from '../../data/demoData';
import { formatNumberRu, stripTrailingEmoji } from '../../utils/formatters';
import { tryParseWrappedBundle } from '../../share/shareWrapped';

interface SetupScreenProps {
  parsedChat: ParsedChatResult | null;
  config: AnalysisConfig;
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
  onParsed,
  onLoadedBundle,
  onUpdateConfig,
  onProceedToCurate,
}: SetupScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState<ParseProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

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

      const tz = config.timezone || detectedTz;
      const result = await parseTelegramFileInput(files, tz, setProgress);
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
              background: 'rgba(30,255,150,0.1)',
              border: '1px solid rgba(30,255,150,0.32)',
              color: '#1EFF96',
              padding: '6px 12px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            <ShieldCheck size={14} />
            100% локально в браузере · данные не покидают устройство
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

          {/* Progress indicator */}
          {progress && (
            <div style={{ marginTop: 20 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  marginBottom: 6,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <span>{progress.detail}</span>
                <span>{progress.percent}%</span>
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

        {/* How-to export guide toggle */}
        <div style={{ marginBottom: 24 }}>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'transparent',
              border: 'none',
              color: 'rgba(243,240,232,0.72)',
              cursor: 'pointer',
              fontSize: 13,
              padding: 0,
            }}
          >
            <HelpCircle size={15} />
            Как экспортировать переписку из Telegram Desktop?
            {showGuide ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showGuide && (
            <div
              style={{
                marginTop: 10,
                background: '#15151C',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 16,
                padding: 16,
                fontSize: 13.5,
                lineHeight: 1.55,
                color: 'rgba(243,240,232,0.8)',
              }}
            >
              1. Откройте нужный личный чат в <strong>Telegram Desktop</strong> (на компьютере).
              <br />
              2. Нажмите <strong>⋮ → Экспорт истории чата</strong> (Export chat history).
              <br />
              3. В самом низу в пункте «Формат» выберите{' '}
              <strong style={{ color: '#CCFF00' }}>Машиночитаемый JSON (result.json)</strong>. Для
              мгновенной выгрузки можно снять галочки с фото и видео — текстовые метаданные,
              стикеры, реакции, длительность голосовых и кружочков всё равно сохранятся в JSON!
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

            <button
              type="button"
              onClick={onProceedToCurate}
              style={{
                width: '100%',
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
                cursor: 'pointer',
              }}
            >
              <Play size={18} fill="#0C0C0F" />
              Запустить анализ и проверить моменты
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
