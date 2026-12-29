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
import type {
  ChatAnalyticsResult,
  CuratedMoment,
  LiveMediaBundle,
  Nomination,
} from '../../types/wrapped';
import { formatNumberRu } from '../../utils/formatters';

interface MomentCuratorProps {
  analytics: ChatAnalyticsResult;
  onUpdateMoments: (moments: CuratedMoment[]) => void;
  onUpdateNominations: (nominations: Nomination[]) => void;
  onUpdateLiveMedia: (nextMedia: LiveMediaBundle | undefined) => void;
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
  onUpdateLiveMedia,
  onBack,
  onLaunchStory,
}: MomentCuratorProps) {
  const [activeTab, setActiveTab] = useState<'moments' | 'nominations'>('moments');
  const [editingMomentId, setEditingMomentId] = useState<string | null>(null);
  const [showAllMediaCandidates, setShowAllMediaCandidates] = useState(false);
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

        {/* Live media preview, smart selection reasons & manual picker */}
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
            {(() => {
              const lm = analytics.liveMedia;
              const selectedPhotos = lm.photos.filter((p) => p.selected !== false);
              const selectedCircles = lm.circles.filter((c) => c.selected !== false);
              const visiblePhotos = showAllMediaCandidates ? lm.photos : lm.photos.slice(0, 6);
              const visibleCircles = showAllMediaCandidates ? lm.circles : lm.circles.slice(0, 4);

              const togglePhoto = (id: number) => {
                onUpdateLiveMedia({
                  ...lm,
                  photos: lm.photos.map((p) =>
                    p.id === id ? { ...p, selected: p.selected === false } : p
                  ),
                });
              };

              const setHeroPhoto = (id: number) => {
                onUpdateLiveMedia({
                  ...lm,
                  photos: lm.photos.map((p) => ({
                    ...p,
                    selected: p.id === id ? true : p.selected,
                    isHero: p.id === id,
                  })),
                });
              };

              const toggleCircle = (id: number) => {
                onUpdateLiveMedia({
                  ...lm,
                  circles: lm.circles.map((c) =>
                    c.id === id ? { ...c, selected: c.selected === false } : c
                  ),
                });
              };

              return (
                <>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      marginBottom: lm.enabled ? 12 : 0,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 15, color: '#00C4FF' }}>
                        Живые медиа из переписки (умный отбор)
                      </div>
                      <div style={{ fontSize: 12.5, color: 'rgba(243,240,232,0.72)' }}>
                        Выбрано фото: {selectedPhotos.length}/{lm.photos.length} · Кружочков:{' '}
                        {selectedCircles.length}/{lm.circles.length} · Стикеры: {lm.stickers.length} · ГС:{' '}
                        {lm.voices.length}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdateLiveMedia({ ...lm, enabled: !lm.enabled })}
                      style={{
                        background: lm.enabled ? '#00C4FF' : 'rgba(255,255,255,0.1)',
                        color: lm.enabled ? '#0C0C0F' : '#F3F0E8',
                        border: 'none',
                        borderRadius: 999,
                        padding: '8px 14px',
                        fontWeight: 800,
                        fontSize: 12.5,
                        cursor: 'pointer',
                      }}
                    >
                      {lm.enabled ? 'Показывать в Stories ✓' : 'Медиа скрыты'}
                    </button>
                  </div>

                  {lm.enabled && (
                    <div style={{ display: 'grid', gap: 14 }}>
                      <div
                        style={{
                          fontSize: 12,
                          color: 'rgba(243,240,232,0.68)',
                          lineHeight: 1.45,
                          background: 'rgba(255,255,255,0.04)',
                          borderRadius: 12,
                          padding: '9px 12px',
                        }}
                      >
                        Алгоритм поднял фото и кружочки с реакциями, подписями и смехом рядом. Нажмите на
                        карточку, чтобы убрать лишний кадр, или отметьте <strong>★ Обложка</strong> для
                        главного фото в «Итогах».
                      </div>

                      {visiblePhotos.length > 0 && (
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              marginBottom: 8,
                            }}
                          >
                            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#CCFF00' }}>
                              Фотографии для слайда «Фотоальбом» и «Итоги»:
                            </span>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateLiveMedia({
                                    ...lm,
                                    photos: lm.photos.map((p, i) => ({
                                      ...p,
                                      selected: i < 4,
                                      isHero: i === 0,
                                    })),
                                  })
                                }
                                style={{
                                  background: 'rgba(255,255,255,0.08)',
                                  color: '#F3F0E8',
                                  border: '1px solid rgba(255,255,255,0.14)',
                                  borderRadius: 999,
                                  padding: '4px 10px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                Авто топ-4
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateLiveMedia({
                                    ...lm,
                                    photos: lm.photos.map((p) => ({ ...p, selected: false })),
                                  })
                                }
                                style={{
                                  background: 'rgba(255,255,255,0.06)',
                                  color: 'rgba(243,240,232,0.75)',
                                  border: '1px solid rgba(255,255,255,0.12)',
                                  borderRadius: 999,
                                  padding: '4px 10px',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                Снять фото
                              </button>
                            </div>
                          </div>

                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                              gap: 8,
                            }}
                          >
                            {visiblePhotos.map((p) => {
                              const active = p.selected !== false;
                              return (
                                <div
                                  key={p.id}
                                  style={{
                                    background: active
                                      ? 'rgba(204,255,0,0.08)'
                                      : 'rgba(255,255,255,0.03)',
                                    border: active
                                      ? '1.5px solid #CCFF00'
                                      : '1px solid rgba(255,255,255,0.1)',
                                    borderRadius: 12,
                                    padding: 7,
                                    opacity: active ? 1 : 0.52,
                                    display: 'grid',
                                    gap: 6,
                                  }}
                                >
                                  <div
                                    onClick={() => togglePhoto(p.id)}
                                    style={{ position: 'relative', cursor: 'pointer' }}
                                  >
                                    <img
                                      src={p.url}
                                      alt={p.dateLabel}
                                      style={{
                                        width: '100%',
                                        height: 92,
                                        objectFit: 'cover',
                                        borderRadius: 8,
                                        display: 'block',
                                      }}
                                    />
                                    <span
                                      style={{
                                        position: 'absolute',
                                        top: 5,
                                        right: 5,
                                        background: active ? '#CCFF00' : 'rgba(12,12,15,0.85)',
                                        color: active ? '#0C0C0F' : '#F3F0E8',
                                        borderRadius: 999,
                                        padding: '2px 7px',
                                        fontSize: 10,
                                        fontWeight: 800,
                                      }}
                                    >
                                      {active ? '✓ Вкл' : 'Скрыто'}
                                    </span>
                                  </div>
                                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#F3F0E8' }}>
                                    {p.authorName} · {p.dateLabel}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 10.5,
                                      color: '#00C4FF',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                    title={p.caption || p.reason}
                                  >
                                    {p.caption ? `«${p.caption}»` : p.reason}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setHeroPhoto(p.id)}
                                    style={{
                                      background: p.isHero ? '#FFE600' : 'rgba(255,255,255,0.08)',
                                      color: p.isHero ? '#0C0C0F' : 'rgba(243,240,232,0.78)',
                                      border: 'none',
                                      borderRadius: 8,
                                      padding: '4px 6px',
                                      fontSize: 10,
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {p.isHero ? '★ Главная обложка' : '☆ На обложку'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {visibleCircles.length > 0 && (
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              marginBottom: 8,
                            }}
                          >
                            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#00C4FF' }}>
                              Кружочки для слайда «Ваш личный видео-подкаст»:
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateLiveMedia({
                                  ...lm,
                                  circles: lm.circles.map((c) => ({ ...c, selected: false })),
                                })
                              }
                              style={{
                                background: 'rgba(255,255,255,0.06)',
                                color: 'rgba(243,240,232,0.75)',
                                border: '1px solid rgba(255,255,255,0.12)',
                                borderRadius: 999,
                                padding: '4px 10px',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              Снять кружочки
                            </button>
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                            {visibleCircles.map((c) => {
                              const active = c.selected !== false;
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => toggleCircle(c.id)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    background: active
                                      ? 'rgba(0,196,255,0.12)'
                                      : 'rgba(255,255,255,0.03)',
                                    border: active
                                      ? '1.5px solid #00C4FF'
                                      : '1px solid rgba(255,255,255,0.1)',
                                    borderRadius: 999,
                                    padding: '5px 12px 5px 5px',
                                    color: '#F3F0E8',
                                    cursor: 'pointer',
                                    opacity: active ? 1 : 0.5,
                                  }}
                                >
                                  {c.thumbUrl ? (
                                    <img
                                      src={c.thumbUrl}
                                      alt={c.dateLabel}
                                      style={{
                                        width: 42,
                                        height: 42,
                                        objectFit: 'cover',
                                        borderRadius: 999,
                                        border: '2px solid #CCFF00',
                                      }}
                                    />
                                  ) : (
                                    <span style={{ width: 42, height: 42, display: 'grid', placeItems: 'center' }}>
                                      🎥
                                    </span>
                                  )}
                                  <div style={{ textAlign: 'left' }}>
                                    <div style={{ fontSize: 11.5, fontWeight: 800 }}>
                                      {c.authorName} · {c.dateLabel} {active ? '✓' : ''}
                                    </div>
                                    <div style={{ fontSize: 10, color: '#CCFF00' }}>{c.reason}</div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {(lm.photos.length > 6 || lm.circles.length > 4) && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setShowAllMediaCandidates((v) => !v)}
                            style={{
                              background: 'transparent',
                              color: '#00C4FF',
                              border: '1px dashed rgba(0,196,255,0.45)',
                              borderRadius: 999,
                              padding: '6px 12px',
                              fontSize: 11.5,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {showAllMediaCandidates
                              ? 'Скрыть доп. кандидаты'
                              : `Показать ещё кандидаты (${lm.photos.length} фото, ${lm.circles.length} круж.)`}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              );
            })()}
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
