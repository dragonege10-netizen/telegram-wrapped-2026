import type { PrivacyMode } from '../types/wrapped';

export function pluralizeRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.round(n));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export function formatNumberRu(n: number): string {
  return Math.round(n).toLocaleString('ru-RU');
}

export const MONTHS_RU_NOM = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

export const MONTHS_RU_GEN = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

export const MONTHS_RU_SHORT = [
  'ЯНВ',
  'ФЕВ',
  'МАР',
  'АПР',
  'МАЙ',
  'ИЮН',
  'ИЮЛ',
  'АВГ',
  'СЕН',
  'ОКТ',
  'НОЯ',
  'ДЕК',
];

export const WEEKDAYS_RU = [
  'воскресенье',
  'понедельник',
  'вторник',
  'среду',
  'четверг',
  'пятницу',
  'субботу',
];

export function formatDateKeyRu(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return `${d} ${MONTHS_RU_GEN[m - 1] || ''} ${y}`.trim();
}

export function formatDateKeyShortRu(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number);
  if (!m || !d) return dateKey;
  return `${d} ${MONTHS_RU_GEN[m - 1] || ''}`.trim();
}

export function formatDurationRu(totalSeconds: number | null): string {
  if (totalSeconds === null || Number.isNaN(totalSeconds)) return '—';
  const sec = Math.max(0, Math.round(totalSeconds));
  if (sec < 60) return `${sec} сек`;
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (mins < 60) {
    return remSec > 0 && mins < 10 ? `${mins} мин ${remSec} сек` : `${mins} мин`;
  }
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hours} ч ${remMins} мин` : `${hours} ч`;
}

export function stripTrailingEmoji(name: string): string {
  return name.replace(/[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/gu, '').trim() || name.trim();
}

export function getFirstWordName(name: string): string {
  const clean = stripTrailingEmoji(name);
  if (/^Участник\s+[№#]?\d+$/i.test(clean)) return clean;
  return clean.split(/\s+/)[0] || clean;
}

export function getSafePersonName(
  name: string,
  role: 'A' | 'B',
  privacyMode: PrivacyMode
): string {
  if (privacyMode === 'anonymous' || privacyMode === 'stats-only') {
    return role === 'A' ? 'Участник 1' : 'Участник 2';
  }
  return stripTrailingEmoji(name);
}

export function maskQuoteForPrivacy(
  text: string,
  privacyMode: PrivacyMode
): string {
  if (privacyMode === 'no-quotes' || privacyMode === 'stats-only') {
    return '«Личная цитата скрыта настройками приватности 🔒»';
  }
  return text;
}

export function truncateText(text: string, maxLen = 180): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}
