import { useState } from 'react';
import {
  Check,
  Edit3,
  EyeOff,
  Plus,
  Sparkles,
  Award,
  MessageSquareQuote,
  Heart,
  Flame,
  ArrowLeft,
  Play,
} from 'lucide-react';
import type { ChatAnalyticsResult, CuratedMoment, Nomination } from '../../types/wrapped';
import { formatNumberRu } from '../../utils/formatters';

interface MomentCuratorProps {
  analytics: ChatAnalyticsResult;
  onUpdateMoments: (moments: CuratedMoment[]) => void;
  onUpdateNominations: (nominations: Nomination[]) => void;
  onToggleLiveMedia: (enabled: boolean) => void;
  onBack: () => void;
  onLaunchStory: () => void;
}

const CATEGORY_LABELS: Record<CuratedMoment['category'], { label: string; color: string }> = {
  dialogue: { label: 'Смешной диалог', color: '#CCFF00' },
  inside_joke: { label: 'Внутренняя шутка', color: '#00C4FF' },
  meme: { label: 'Мем года', color: '#FFE600' },
  typo: { label: 'Опечатка / Всплеск', color: '#FF6B00' },
  unexpected: { label: 'Неожиданный ответ', color: '#8B6EFF' },
  warm: { label: 'Тёплый момент', color: '#FF2B8E' },
};

export function MomentCurator({
  analytics,
  onUpdateMoments,
  onUpdateNominations,
  onToggleLiveMedia,
  onBack,
  onLaunchStory,
}: MomentCuratorProps) {
  const [activeTab, setActiveTab] = useState<'moments' | 'nominations'>('moments');
  const [editingMomentId, setEditingMomentId] = useState<string | null>(null);
  const [editingNomId, setEditingNomId] = useState<string | null>(null);
  const [addingCustom, setAddingCustom] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customQuote, setCustomQuote] = useState('');
  const [customAuthor, setCustomAuthor] = useState(analytics.personA.shortName);
  const [customCategory, setCustomCategory] = useState<CuratedMoment['category']>('dialogue');

  const approvedMomentsCount = analytics.curatedMoments.filter((m) => m.approved).length;
  const approvedNomsCount = analytics.nominations.filter((n) => n.approved).length;

  const toggleMoment = (id: string) => {
    onUpdateMoments(
      analytics.curatedMoments.map((m) => (m.id === id ? { ...m, approved: !m.approved } : m))
    );
  };

  const updateMomentField = (id: string, patch: Partial<CuratedMoment>) => {
    onUpdateMoments(
      analytics.curatedMoments.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  };

  const updateMomentLineText = (momentId: string, lineIdx: number, newText: string) => {
    onUpdateMoments(
      analytics.curatedMoments.map((m) => {
        if (m.id !== momentId) return m;
        const nextLines = m.lines.map((line, idx) =>
          idx === lineIdx ? { ...line, text: newText } : line
        );
        return { ...m, lines: nextLines };
      })
    );
  };

  const toggleNomination = (id: string) => {
    onUpdateNominations(
      analytics.nominations.map((n) => (n.id === id ? { ...n, approved: !n.approved } : n))
    );
  };

  const updateNomField = (id: string, patch: Partial<Nomination>) => {
    onUpdateNominations(
      analytics.nominations.map((n) => (n.id === id ? { ...n, ...patch } : n))
    );
  };

  const handleAddCustomMoment = () => {
    if (!customQuote.trim()) return;
    const newMoment: CuratedMoment = {
      id: `custom-${Date.now()}`,
      category: customCategory,
      title: customTitle.trim() || 'Наш особенный момент',
      subtitle: 'Добавлено вручную',
      dateLabel: '2026',
      lines: [
        {
          messageId: Date.now(),
          authorId:
            customAuthor === analytics.personA.shortName
              ? analytics.personA.id
              : analytics.personB.id,
          authorName: customAuthor,
          text: customQuote.trim(),
          dateLabel: '2026',
          timeLabel: '★',
        },
      ],
      contextNote: 'Добавлено перед генерацией истории',
      score: 999,
      approved: true,
    };
    onUpdateMoments([newMoment, ...analytics.curatedMoments]);
    setCustomTitle('');
    setCustomQuote('');
    setAddingCustom(false);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0D0D10',
        color: '#F3F0E8',
        padding: '24px 16px 120px',
      }}
    >
      <div style={{ maxWidth: 920, margin: '0 auto' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 24,
          }}
        >
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.16)',
              color: '#F3F0E8',
              padding: '10px 16px',
              borderRadius: 999,
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            <ArrowLeft size={16} />
            Назад к настройкам
          </button>

          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              color: '#CCFF00',
              background: 'rgba(204,255,0,0.12)',
              border: '1px solid rgba(204,255,0,0.35)',
              padding: '6px 12px',
              borderRadius: 999,
            }}
          >
            {formatNumberRu(analytics.totalMessages)} сообщ. · {analytics.activeDaysCount} активн. дней
          </div>
        </div>

        {/* Title */}
        <div style={{ marginBottom: 24 }}>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 12,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#00C4FF',
              marginBottom: 8,
            }}
          >
            ШАГ 2 ИЗ 2 · ПОДТВЕРЖДЕНИЕ ПОДБОРКИ
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(26px, 5vw, 44px)',
              lineHeight: 1.08,
              margin: '0 0 10px',
              fontWeight: 800,
            }}
          >
            Проверьте смешные моменты и номинации
          </h1>
          <p style={{ margin: 0, color: 'rgba(243,240,232,0.72)', fontSize: 15, maxWidth: 680 }}>
            Алгоритм проанализировал вашу переписку локально и выбрал лучшие диалоги, опечатки,
            внутренние мемы и награды. Вы можете отредактировать любую цитату, скрыть лишнее или
            добавить свой момент.
          </p>
        </div>

        {/* Live media preview & toggle if folder/ZIP had media */}
        {analytics.liveMedia && (
          <div
            style={{
              background: '#16161E',
              border: '1px solid rgba(0,196,255,0.38)',
              borderRadius: 18,
              padding: 16,
              marginBottom: 20,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: analytics.liveMedia.enabled ? 12 : 0,
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: 15, color: '#00C4FF' }}>
                  Живые медиа из вашей папки найдены!
                </div>
                <div style={{ fontSize: 12.5, color: 'rgba(243,240,232,0.7)' }}>
                  Фото: {analytics.liveMedia.photos.length} · Стикеры:{' '}
                  {analytics.liveMedia.stickers.length} · Кружочки:{' '}
                  {analytics.liveMedia.circles.length} · ГС: {analytics.liveMedia.voices.length}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleLiveMedia(!analytics.liveMedia?.enabled)}
                style={{
                  background: analytics.liveMedia.enabled ? '#00C4FF' : 'rgba(255,255,255,0.1)',
                  color: analytics.liveMedia.enabled ? '#0C0C0F' : '#F3F0E8',
                  border: 'none',
                  borderRadius: 999,
                  padding: '8px 14px',
                  fontWeight: 800,
                  fontSize: 12.5,
                  cursor: 'pointer',
                }}
              >
                {analytics.liveMedia.enabled ? 'Показывать в Stories ✓' : 'Скрыть медиа'}
              </button>
            </div>

            {analytics.liveMedia.enabled && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {analytics.liveMedia.photos.map((p) => (
                  <img
                    key={p.id}
                    src={p.url}
                    alt={p.dateLabel}
                    style={{
                      width: 56,
                      height: 56,
                      objectFit: 'cover',
                      borderRadius: 10,
                      border: '1.5px solid rgba(255,255,255,0.2)',
                    }}
                  />
                ))}
                {analytics.liveMedia.stickers.map((s, idx) => (
                  <img
                    key={idx}
                    src={s.url}
                    alt={s.emoji}
                    style={{
                      width: 56,
                      height: 56,
                      objectFit: 'contain',
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.06)',
                      padding: 4,
                    }}
                  />
                ))}
                {analytics.liveMedia.circles.map((c) =>
                  c.thumbUrl ? (
                    <img
                      key={c.id}
                      src={c.thumbUrl}
                      alt={c.dateLabel}
                      style={{
                        width: 56,
                        height: 56,
                        objectFit: 'cover',
                        borderRadius: 999,
                        border: '2px solid #CCFF00',
                      }}
                    />
                  ) : null
                )}
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => setActiveTab('moments')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '12px 18px',
              borderRadius: 14,
              border: 'none',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: 14,
              background: activeTab === 'moments' ? '#CCFF00' : 'rgba(255,255,255,0.08)',
              color: activeTab === 'moments' ? '#0C0C0F' : '#F3F0E8',
            }}
          >
            <MessageSquareQuote size={17} />
            Моменты и диалоги ({approvedMomentsCount}/{analytics.curatedMoments.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('nominations')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '12px 18px',
              borderRadius: 14,
              border: 'none',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: 14,
              background: activeTab === 'nominations' ? '#FFE600' : 'rgba(255,255,255,0.08)',
              color: activeTab === 'nominations' ? '#0C0C0F' : '#F3F0E8',
            }}
          >
            <Award size={17} />
            Номинации ({approvedNomsCount}/{analytics.nominations.length})
          </button>

          {activeTab === 'moments' && (
            <button
              type="button"
              onClick={() => setAddingCustom((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '12px 16px',
                borderRadius: 14,
                border: '1px dashed rgba(255,255,255,0.3)',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 14,
                background: 'transparent',
                color: '#F3F0E8',
                marginLeft: 'auto',
              }}
            >
              <Plus size={16} />
              Добавить свой момент
            </button>
          )}
        </div>

        {/* Custom moment form */}
        {addingCustom && activeTab === 'moments' && (
          <div
            style={{
              background: '#17171F',
              border: '1px solid #CCFF00',
              borderRadius: 20,
              padding: 20,
              marginBottom: 20,
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 16 }}>
              Добавить свою цитату или шутку
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
                marginBottom: 12,
              }}
            >
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Заголовок (например: Легендарная фраза)"
                style={{
                  background: '#0D0D10',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 10,
                  padding: '10px 12px',
                  color: '#F3F0E8',
                  fontSize: 14,
                }}
              />
              <select
                value={customAuthor}
                onChange={(e) => setCustomAuthor(e.target.value)}
                style={{
                  background: '#0D0D10',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 10,
                  padding: '10px 12px',
                  color: '#F3F0E8',
                  fontSize: 14,
                }}
              >
                <option value={analytics.personA.shortName}>{analytics.personA.shortName}</option>
                <option value={analytics.personB.shortName}>{analytics.personB.shortName}</option>
              </select>
              <select
                value={customCategory}
                onChange={(e) =>
                  setCustomCategory(e.target.value as CuratedMoment['category'])
                }
                style={{
                  background: '#0D0D10',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 10,
                  padding: '10px 12px',
                  color: '#F3F0E8',
                  fontSize: 14,
                }}
              >
                <option value="dialogue">Смешной диалог</option>
                <option value="inside_joke">Внутренняя шутка</option>
                <option value="warm">Тёплый момент</option>
                <option value="typo">Опечатка / абсурд</option>
              </select>
            </div>
            <textarea
              value={customQuote}
              onChange={(e) => setCustomQuote(e.target.value)}
              placeholder="Текст сообщения или цитаты..."
              rows={3}
              style={{
                width: '100%',
                background: '#0D0D10',
                border: '1px solid rgba(255,255,255,0.18)',
                borderRadius: 10,
                padding: '10px 12px',
                color: '#F3F0E8',
                fontSize: 14,
                marginBottom: 12,
                resize: 'vertical',
              }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={handleAddCustomMoment}
                style={{
                  background: '#CCFF00',
                  color: '#0C0C0F',
                  border: 'none',
                  borderRadius: 10,
                  padding: '10px 16px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Добавить в подборку
              </button>
              <button
                type="button"
                onClick={() => setAddingCustom(false)}
                style={{
                  background: 'transparent',
                  color: 'rgba(243,240,232,0.7)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: 10,
                  padding: '10px 16px',
                  cursor: 'pointer',
                }}
              >
                Отмена
              </button>
            </div>
          </div>
        )}

        {/* Moments list */}
        {activeTab === 'moments' && (
          <div style={{ display: 'grid', gap: 14 }}>
            {analytics.curatedMoments.length === 0 && (
              <div
                style={{
                  padding: 32,
                  textAlign: 'center',
                  background: '#16161C',
                  borderRadius: 20,
                  color: 'rgba(243,240,232,0.65)',
                }}
              >
                В выбранном диапазоне пока мало текстовых диалогов — вы можете добавить момент
                вручную или запустить историю прямо сейчас.
              </div>
            )}

            {analytics.curatedMoments.map((m) => {
              const cat = CATEGORY_LABELS[m.category];
              const isEditing = editingMomentId === m.id;
              return (
                <div
                  key={m.id}
                  style={{
                    background: m.approved ? '#16161D' : 'rgba(22,22,29,0.45)',
                    border: m.approved
                      ? '1px solid rgba(255,255,255,0.16)'
                      : '1px dashed rgba(255,255,255,0.12)',
                    borderRadius: 20,
                    padding: 18,
                    opacity: m.approved ? 1 : 0.58,
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      marginBottom: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          background: cat.color,
                          color: '#0C0C0F',
                          fontSize: 11,
                          fontWeight: 800,
                          padding: '4px 10px',
                          borderRadius: 999,
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                        }}
                      >
                        {cat.label}
                      </span>
                      {isEditing ? (
                        <input
                          type="text"
                          value={m.title}
                          onChange={(e) => updateMomentField(m.id, { title: e.target.value })}
                          style={{
                            background: '#0D0D10',
                            border: '1px solid rgba(255,255,255,0.25)',
                            color: '#F3F0E8',
                            borderRadius: 8,
                            padding: '4px 10px',
                            fontWeight: 700,
                            fontSize: 15,
                          }}
                        />
                      ) : (
                        <strong style={{ fontSize: 16 }}>{m.title}</strong>
                      )}
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 12,
                          color: 'rgba(243,240,232,0.55)',
                        }}
                      >
                        {m.dateLabel}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => setEditingMomentId(isEditing ? null : m.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          background: 'rgba(255,255,255,0.08)',
                          border: 'none',
                          color: '#F3F0E8',
                          padding: '7px 12px',
                          borderRadius: 10,
                          cursor: 'pointer',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        <Edit3 size={13} />
                        {isEditing ? 'Готово' : 'Править'}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleMoment(m.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          background: m.approved ? '#CCFF00' : 'rgba(255,255,255,0.08)',
                          color: m.approved ? '#0C0C0F' : '#F3F0E8',
                          border: 'none',
                          padding: '7px 12px',
                          borderRadius: 10,
                          cursor: 'pointer',
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {m.approved ? <Check size={14} /> : <EyeOff size={14} />}
                        {m.approved ? 'Включён' : 'Скрыт'}
                      </button>
                    </div>
                  </div>

                  {/* Dialogue lines */}
                  <div style={{ display: 'grid', gap: 8 }}>
                    {m.lines.map((line, lIdx) => (
                      <div
                        key={`${line.messageId}-${lIdx}`}
                        style={{
                          background: 'rgba(255,255,255,0.04)',
                          borderLeft: `3px solid ${cat.color}`,
                          padding: '8px 12px',
                          borderRadius: '0 10px 10px 0',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 12,
                            color: 'rgba(243,240,232,0.6)',
                            marginBottom: 4,
                          }}
                        >
                          <span style={{ fontWeight: 700, color: cat.color }}>
                            {line.authorName}
                          </span>
                          <span style={{ fontFamily: 'var(--font-mono)' }}>{line.timeLabel}</span>
                        </div>
                        {isEditing ? (
                          <textarea
                            value={line.text}
                            onChange={(e) => updateMomentLineText(m.id, lIdx, e.target.value)}
                            rows={2}
                            style={{
                              width: '100%',
                              background: '#0D0D10',
                              border: '1px solid rgba(255,255,255,0.2)',
                              borderRadius: 8,
                              color: '#F3F0E8',
                              padding: '6px 8px',
                              fontSize: 14,
                            }}
                          />
                        ) : (
                          <div style={{ fontSize: 14, lineHeight: 1.45 }}>{line.text}</div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 12,
                      color: 'rgba(243,240,232,0.52)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    {m.category === 'warm' ? <Heart size={12} /> : <Flame size={12} />}
                    {m.contextNote}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Nominations list */}
        {activeTab === 'nominations' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 14,
            }}
          >
            {analytics.nominations.map((nom) => {
              const isEditing = editingNomId === nom.id;
              return (
                <div
                  key={nom.id}
                  style={{
                    background: nom.approved ? '#16161D' : 'rgba(22,22,29,0.45)',
                    border: nom.approved
                      ? '1px solid rgba(255,230,0,0.35)'
                      : '1px dashed rgba(255,255,255,0.14)',
                    borderRadius: 20,
                    padding: 18,
                    opacity: nom.approved ? 1 : 0.55,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 10,
                      }}
                    >
                      <span style={{ fontSize: 30 }}>{nom.badgeEmoji}</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => setEditingNomId(isEditing ? null : nom.id)}
                          style={{
                            background: 'rgba(255,255,255,0.08)',
                            border: 'none',
                            color: '#F3F0E8',
                            padding: '6px 10px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: 12,
                          }}
                        >
                          {isEditing ? 'Готово' : 'Править'}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleNomination(nom.id)}
                          style={{
                            background: nom.approved ? '#FFE600' : 'rgba(255,255,255,0.08)',
                            color: nom.approved ? '#0C0C0F' : '#F3F0E8',
                            border: 'none',
                            padding: '6px 10px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {nom.approved ? 'Оставить' : 'Скрыть'}
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div style={{ display: 'grid', gap: 8 }}>
                        <input
                          type="text"
                          value={nom.title}
                          onChange={(e) => updateNomField(nom.id, { title: e.target.value })}
                          style={{
                            background: '#0D0D10',
                            border: '1px solid rgba(255,255,255,0.2)',
                            color: '#F3F0E8',
                            borderRadius: 8,
                            padding: '6px 10px',
                            fontWeight: 700,
                          }}
                        />
                        <textarea
                          value={nom.reason}
                          onChange={(e) => updateNomField(nom.id, { reason: e.target.value })}
                          rows={2}
                          style={{
                            background: '#0D0D10',
                            border: '1px solid rgba(255,255,255,0.2)',
                            color: '#F3F0E8',
                            borderRadius: 8,
                            padding: '6px 10px',
                            fontSize: 13,
                          }}
                        />
                      </div>
                    ) : (
                      <>
                        <div
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: 17,
                            fontWeight: 800,
                            marginBottom: 6,
                          }}
                        >
                          {nom.title}
                        </div>
                        <div
                          style={{
                            display: 'inline-block',
                            background: '#FFE600',
                            color: '#0C0C0F',
                            fontWeight: 800,
                            fontSize: 12,
                            padding: '2px 10px',
                            borderRadius: 999,
                            marginBottom: 8,
                          }}
                        >
                          Победитель: {nom.winnerName}
                        </div>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 13.5,
                            color: 'rgba(243,240,232,0.78)',
                            lineHeight: 1.45,
                          }}
                        >
                          {nom.reason}
                        </p>
                      </>
                    )}
                  </div>

                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 12,
                      color: '#00C4FF',
                      borderTop: '1px solid rgba(255,255,255,0.08)',
                      paddingTop: 10,
                    }}
                  >
                    {nom.evidenceStat}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Bottom Launch Bar */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'rgba(13,13,16,0.92)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid rgba(255,255,255,0.12)',
          padding: '14px 16px',
          zIndex: 40,
        }}
      >
        <div
          style={{
            maxWidth: 920,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: 13, color: 'rgba(243,240,232,0.75)' }}>
            <Sparkles
              size={14}
              style={{ display: 'inline', verticalAlign: 'text-bottom', color: '#CCFF00', marginRight: 6 }}
            />
            Подтверждено: <strong>{approvedMomentsCount}</strong> моментов и{' '}
            <strong>{approvedNomsCount}</strong> номинаций
          </div>
          <button
            type="button"
            onClick={onLaunchStory}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              background: '#CCFF00',
              color: '#0C0C0F',
              border: 'none',
              padding: '14px 26px',
              borderRadius: 999,
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: 15,
              cursor: 'pointer',
              boxShadow: '0 8px 30px rgba(204,255,0,0.28)',
            }}
          >
            <Play size={18} fill="#0C0C0F" />
            Запустить Telegram Wrapped 2026
          </button>
        </div>
      </div>
    </div>
  );
}
