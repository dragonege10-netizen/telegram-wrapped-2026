// Russian casual chat NLP helpers: emoji extraction, stopwords, laughter, warmth, and topics

const RU_STOPWORDS = new Set([
  'и', 'в', 'во', 'не', 'что', 'он', 'на', 'я', 'с', 'со', 'как', 'а', 'то', 'все', 'всё',
  'она', 'так', 'его', 'но', 'да', 'ты', 'к', 'у', 'же', 'вы', 'за', 'бы', 'по', 'только',
  'ее', 'её', 'мне', 'было', 'вот', 'от', 'меня', 'еще', 'ещё', 'нет', 'о', 'из', 'ему',
  'теперь', 'когда', 'даже', 'ну', 'вдруг', 'ли', 'если', 'уже', 'или', 'ни', 'быть', 'был',
  'него', 'до', 'вас', 'нибудь', 'опять', 'уж', 'вам', 'ведь', 'там', 'потом', 'себя',
  'ничего', 'ей', 'может', 'они', 'тут', 'где', 'есть', 'надо', 'ней', 'для', 'мы', 'тебя',
  'их', 'чем', 'была', 'сам', 'чтоб', 'без', 'будто', 'чего', 'раз', 'тоже', 'себе', 'под',
  'будет', 'ж', 'тогда', 'кто', 'этот', 'того', 'потому', 'этого', 'какой', 'совсем', 'ним',
  'здесь', 'этом', 'один', 'почти', 'мой', 'тем', 'чтобы', 'нее', 'неё', 'сейчас', 'были',
  'куда', 'зачем', 'всех', 'никогда', 'можно', 'при', 'наконец', 'два', 'об', 'другой',
  'хоть', 'после', 'над', 'больше', 'тот', 'через', 'эти', 'нас', 'про', 'всего', 'них',
  'какая', 'много', 'разве', 'три', 'эту', 'моя', 'впрочем', 'хорошо', 'свою', 'этой',
  'перед', 'иногда', 'лучше', 'чуть', 'том', 'нельзя', 'такой', 'им', 'более', 'всегда',
  'конечно', 'всю', 'между', 'это', 'просто', 'очень', 'короче', 'типа', 'вроде', 'кажется',
  'буду', 'давай', 'щас', 'ща', 'чет', 'чё', 'че', 'что-то', 'кто-то', 'как-то', 'где-то',
  'пока', 'ладно', 'ок', 'окей', 'ага', 'угу', 'неа', 'нуу', 'ээ', 'блин', 'кстати',
  'вообще', 'реально', 'просто', 'прям', 'самое', 'самый', 'одна', 'одно', 'одни',
  'тебе', 'тобой', 'мной', 'нами', 'вами', 'могу', 'можешь', 'хочу', 'хочешь', 'знаю',
  'знаешь', 'думаю', 'вижу', 'будем', 'будешь', 'были', 'есть', 'будет', 'нету',
  'https', 'http', 'www', 'com', 'ru', 'org', 't.me', 'utm',
]);

const EN_STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'is', 'it', 'this', 'that', 'you', 'i', 'me', 'my', 'we', 'he', 'she', 'they', 'are',
  'was', 'were', 'be', 'been', 'have', 'has', 'do', 'does', 'did', 'so', 'if', 'not',
  'just', 'like', 'ok', 'okay', 'yes', 'no', 'lol', 'omg',
]);

/** Collapse stretched letters (e.g. "рааааф" -> "раф") & stems to cluster meme variants */
export function normalizeMemeToken(word: string): string {
  const collapsed = word
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/(.)\1+/g, '$1');
  return stemRuWord(collapsed);
}

/** Lightweight Russian suffix stemmer for grouping inflected chat words */
export function stemRuWord(word: string): string {
  if (word.length < 5 || !/[а-я]/i.test(word)) return word;
  const suffixes = [
    'ями', 'ами', 'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'ость', 'ение',
    'ать', 'ять', 'ить', 'еть', 'ешь', 'ишь', 'ете', 'ите', 'али', 'яли', 'или',
    'ов', 'ев', 'ей', 'ам', 'ям', 'ах', 'ях', 'ой', 'ий', 'ый', 'ая', 'яя',
    'ое', 'ее', 'ые', 'ие', 'ом', 'ем', 'ую', 'юю', 'у', 'ю', 'а', 'я', 'е', 'и', 'о', 'ы',
  ];
  for (const suf of suffixes) {
    if (word.endsWith(suf) && word.length - suf.length >= 3) {
      return word.slice(0, word.length - suf.length);
    }
  }
  return word;
}

export function isStopword(word: string): boolean {
  if (word.length < 3) return true;
  if (/^\d+$/.test(word)) return true;
  return RU_STOPWORDS.has(word) || EN_STOPWORDS.has(word);
}

/** Tokenize text into meaningful words, stripping URLs and punctuation */
export function tokenizeWords(text: string): string[] {
  if (!text) return [];
  const cleaned = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/@[\w\d_]+/g, ' ')
    .replace(/ё/g, 'е');
  const matches = cleaned.match(/[a-zа-я0-9-]+/gi);
  if (!matches) return [];
  return matches
    .map((w) => w.replace(/^-+|-+$/g, ''))
    .filter((w) => w.length > 0);
}

export function countAllWords(text: string): number {
  if (!text) return 0;
  const cleaned = text
    .replace(/https?:\/\/\S+/g, ' ')
    .trim();
  if (!cleaned) return 0;
  const matches = cleaned.match(/[a-zа-яё0-9]+/gi);
  return matches ? matches.length : 0;
}

/** Extract Unicode emojis accurately, keeping ZWJ sequences and skin tones together */
const EMOJI_REGEX =
  /(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\p{Emoji_Modifier})?)*)/gu;

export function extractEmojis(text: string): string[] {
  if (!text) return [];
  const found = text.match(EMOJI_REGEX);
  if (!found) return [];
  // Normalize ❤️ vs ❤
  return found.map((e) => (e === '❤' ? '❤️' : e));
}

export function normalizeEmoji(e: string): string {
  const trimmed = e.trim();
  if (trimmed === '❤') return '❤️';
  return trimmed;
}

const LAUGHTER_TEXT_REGEX =
  /(?:(?:^|[^\p{L}])(?:ах+ах+|ха+х+а*|хп+х+п*|пх+ах*|аз+аз+|кек+|лол+|ору+|ржу+|угар\p{L}*|смешно+|смеюсь)(?=$|[^\p{L}])|(?:ах){2,}|(?:ха){2,}|(?:хп){2,}|(?:пх){2,}|(?:хе){2,}|ахах|хаха|хпхп|азза|[😂🤣💀😭😹])/iu;

export function isLaughterMessage(text: string, reactions?: Array<{ emoji: string }>): {
  isLaugh: boolean;
  style?: string;
} {
  if (!text && (!reactions || reactions.length === 0)) return { isLaugh: false };
  const lower = text.toLowerCase();

  if (/(?:хп){2,}|хп+х+п*|пх+ах*/iu.test(lower)) return { isLaugh: true, style: 'хпхпхп' };
  if (/(?:ах){2,}|ах+ах+|ха+х+а*|аха|хах/iu.test(lower)) return { isLaugh: true, style: 'ахахах' };
  if (/(?:^|[^\p{L}])(?:ору+|ржу+|угар\p{L}*)(?=$|[^\p{L}])/iu.test(lower)) return { isLaugh: true, style: 'ору / ржу' };
  if (/(?:^|[^\p{L}])(?:лол+|кек+)(?=$|[^\p{L}])/iu.test(lower)) return { isLaugh: true, style: 'лол / кек' };
  if (/[😂🤣😹]/u.test(text)) return { isLaugh: true, style: '😂 / 🤣' };
  if (/💀/u.test(text) && text.length < 40) return { isLaugh: true, style: '💀' };
  if (LAUGHTER_TEXT_REGEX.test(lower)) return { isLaugh: true, style: 'смех' };

  if (reactions?.some((r) => ['😂', '🤣', '💀', '😹'].includes(normalizeEmoji(r.emoji)))) {
    return { isLaugh: true, style: 'реакции 😂' };
  }
  return { isLaugh: false };
}

const LOVE_REGEX =
  /(?:^|[^\p{L}])(?:люблю\s+тебя|я\s+тебя\s+люблю|обожаю\s+тебя|ты\s+лучш\p{L}*|скучаю\s+по\s+тебе|очень\s+скучаю|целую|обнимаю|люблю\s+сильно|безумно\s+люблю|роднуль\p{L}*|солнышко\s+мое|любим\p{L}*)(?=$|[^\p{L}])/iu;

const WARM_EMOJI_REGEX = /[❤️🩷💖💘💝🫂🥰😘😍🫶]/u;

const EXPLICIT_LOVE_PHRASE_REGEX =
  /(?:^|[^\p{L}])(?:я\s+тебя\s+люблю+|я\s+люблю+\s+тебя|тебя\s+(?:очень\s+|так\s+|сильно\s+|безумно\s+)?люблю+|люблю+\s+(?:тебя|сильно|безумно|безмерно|всем\s+сердцем|больше\s+жизни|сво(?:ю|его)\s+(?:жену|мужа|девушку|парня|любим\p{L}*)|родн\p{L}+|солн\p{L}*|котик\p{L}*|зай\p{L}*)|(?:очень|так|сильно|безумно)\s+люблю+(?:\s+тебя)?|обожаю\s+тебя|безумно\s+обожаю|ты\s+мо[яй]\s+любов\p{L}*|i\s+love\s+(?:you|u)|love\s+(?:you|u))(?=$|[^\p{L}])/iu;

const STANDALONE_LOVE_REGEX =
  /^\s*(?:я\s+)?(?:очень\s+|так\s+|сильно\s+|безумно\s+)?люблю+(?:\s+(?:не\s+могу|очень|сильно|безумно))?[\s!.,❤️🩷💖💘💝🫂🥰😘😍🫶💋🤍💕💞💓💗]*$/iu;

const NEGATED_OR_OBJECT_LOVE_REGEX =
  /(?:^|[^\p{L}])не\s+люблю(?=$|[^\p{L}])/iu;

export function isLoveOrWarmMessage(text: string): {
  isExplicitLove: boolean;
  isWarm: boolean;
} {
  if (!text) return { isExplicitLove: false, isWarm: false };
  const lower = text.toLowerCase().replace(/ё/g, 'е');
  const isNegated = NEGATED_OR_OBJECT_LOVE_REGEX.test(lower);
  const isExplicitLove =
    !isNegated &&
    (EXPLICIT_LOVE_PHRASE_REGEX.test(lower) || STANDALONE_LOVE_REGEX.test(lower));
  const isWarm =
    isExplicitLove ||
    (!isNegated && LOVE_REGEX.test(lower)) ||
    /(?:^|[^\p{L}])(?:спасибо тебе|ценю тебя|горжусь тобой|ты молодец|береги себя|сладких снов|доброе утро|доброй ночи|удачи тебе|я рядом|все будет хорошо)(?=$|[^\p{L}])/iu.test(
      lower
    ) ||
    (WARM_EMOJI_REGEX.test(text) && text.length > 4);

  return { isExplicitLove, isWarm };
}

/** Characteristic forms of address / nicknames in Russian chats */
const ADDRESS_TERMS: Array<{ pattern: RegExp; canonical: string }> = [
  { pattern: /(?:^|[\s,!.(])(бро|брат|братан|братишка|братик)(?=$|[\s,!.)?])/gi, canonical: 'бро / брат' },
  { pattern: /(?:^|[\s,!.(])(чел|чувак|мужик)(?=$|[\s,!.)?])/gi, canonical: 'чел / чувак' },
  { pattern: /(?:^|[\s,!.(])(родной|родная|роднуля|родненький)(?=$|[\s,!.)?])/gi, canonical: 'родной/ая' },
  { pattern: /(?:^|[\s,!.(])(солнце|солнышко|котик|зай|зая|киса|малыш|милый|милая|любимый|любимая)(?=$|[\s,!.)?])/gi, canonical: 'котик / солнце' },
  { pattern: /(?:^|[\s,!.(])(друг|дружище|подруга)(?=$|[\s,!.)?])/gi, canonical: 'друг / дружище' },
  { pattern: /(?:^|[\s,!.(])(кент|легенда|босс|шеф|гений|король|королева)(?=$|[\s,!.)?])/gi, canonical: 'легенда / босс' },
  { pattern: /(?:^|[\s,!.(])(дурак|балбес|псих|клоун|чудик)(?=$|[\s,!.)?])/gi, canonical: 'шуточные подколы' },
];

export function extractAddressTerms(text: string): string[] {
  if (!text) return [];
  const lower = text.toLowerCase().replace(/ё/g, 'е');
  const found: string[] = [];
  for (const item of ADDRESS_TERMS) {
    item.pattern.lastIndex = 0;
    if (item.pattern.test(lower)) {
      found.push(item.canonical);
    }
  }
  return found;
}

export interface TopicDefinition {
  id: string;
  label: string;
  emoji: string;
  keywords: string[];
}

export const TOPIC_DEFINITIONS: TopicDefinition[] = [
  {
    id: 'work_study',
    label: 'Работа, дедлайны и проекты',
    emoji: '💻',
    keywords: [
      'работ', 'офис', 'проект', 'дедлайн', 'созвон', 'митинг', 'клиент', 'задач',
      'босс', 'начальник', 'зарплат', 'отпуск', 'код', 'релиз', 'дизайн', 'презентац',
      'учеб', 'пар', 'экзамен', 'диплом', 'универ', 'отчет', 'договор',
    ],
  },
  {
    id: 'food_coffee',
    label: 'Еда, кофе и доставки',
    emoji: '🍕',
    keywords: [
      'кофе', 'пицц', 'суши', 'ролл', 'бургер', 'шаурм', 'завтрак', 'обед', 'ужин',
      'поесть', 'голодн', 'вкусн', 'ресторан', 'кафе', 'доставк', 'чай', 'торт',
      'магазин', 'продукты', 'готов', 'матча', 'раф', 'латте', 'круассан',
    ],
  },
  {
    id: 'plans_meetups',
    label: 'Встречи, планы и «во сколько?»',
    emoji: '📍',
    keywords: [
      'встрет', 'пошли', 'пойдём', 'пойдем', 'гулять', 'заеду', 'приеду', 'выхожу',
      'опаздыв', 'через минут', 'завтра', 'выходн', 'суббот', 'воскрес', 'пятниц',
      'такси', 'метро', 'адрес', 'где ты', 'во сколько', 'собира',
    ],
  },
  {
    id: 'media_games',
    label: 'Кино, музыка, сериалы и игры',
    emoji: '🎬',
    keywords: [
      'фильм', 'сериал', 'кино', 'трек', 'песн', 'музык', 'альбом', 'спотифай',
      'ютуб', 'видос', 'ролик', 'подкаст', 'игр', 'поигра', 'дота', 'кс', 'плойк',
      'книг', 'концерт', 'билет', 'смотрел', 'посмотри', 'послушай', 'рилс', 'тикток',
    ],
  },
  {
    id: 'travel',
    label: 'Поездки, билеты и приключения',
    emoji: '✈️',
    keywords: [
      'билет', 'самолет', 'самолёт', 'поезд', 'аэропорт', 'отель', 'чемодан',
      'море', 'отпуск', 'поездк', 'путешеств', 'город', 'питер', 'москв', 'дубай',
      'турци', 'грузи', 'рейс', 'паспорт', 'виза', 'дорог', 'машин',
    ],
  },
  {
    id: 'sleep_mood',
    label: 'Сон, усталость и вайб дня',
    emoji: '🌙',
    keywords: [
      'спать', 'проснул', 'устал', 'не выспал', 'сон', 'будильник', 'кроват',
      'лежу', 'засыпаю', 'бессонниц', 'настроен', 'вайб', 'грустн', 'кайф',
      'огонь', 'жесть', 'пипец', 'тревож', 'отдохнуть', 'сил нет',
    ],
  },
  {
    id: 'money_shopping',
    label: 'Покупки, скидки и финансы',
    emoji: '💸',
    keywords: [
      'купил', 'купить', 'стоит', 'цена', 'скидк', 'озон', 'вб', 'вайлдберриз',
      'маркет', 'перевел', 'скинь', 'деньг', 'рубл', 'тысяч', 'карт', 'банк',
      'дорого', 'дешево', 'шмот', 'кроссовк', 'куртк', 'заказал',
    ],
  },
  {
    id: 'health_sport',
    label: 'Спорт, зал и самочувствие',
    emoji: '🏋️',
    keywords: [
      'зал', 'тренировк', 'бег', 'шаг', 'спина', 'голова', 'болит', 'температур',
      'врач', 'аптек', 'таблетк', 'витамин', 'здоров', 'пресс', 'качалк', 'йога',
      'простуд', 'заболел', 'полегче',
    ],
  },
];

export function matchTopics(text: string): string[] {
  if (!text || text.length < 3) return [];
  const lower = text.toLowerCase().replace(/ё/g, 'е');
  const matched: string[] = [];
  for (const topic of TOPIC_DEFINITIONS) {
    for (const kw of topic.keywords) {
      if (lower.includes(kw)) {
        matched.push(topic.id);
        break;
      }
    }
  }
  return matched;
}
