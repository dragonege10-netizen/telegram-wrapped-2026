import type { RawTelegramExport, RawTelegramMessage } from '../types/wrapped';

/**
 * Generates a completely fictional, rich 2026 Telegram Desktop export
 * between two close friends/partners ("Саша 🦊" and "Женя") so Demo Mode
 * exercises the exact same parser, analytics, and curation pipeline.
 */
export function buildDemoTelegramExport(): RawTelegramExport {
  const messages: RawTelegramMessage[] = [];
  let id = 100001;

  const pushMsg = (
    from: string,
    fromId: string,
    isoDate: string,
    text: string | Array<string | { type: string; text: string }>,
    extra: Partial<RawTelegramMessage> = {}
  ) => {
    const ts = Math.floor(Date.parse(isoDate) / 1000);
    messages.push({
      id: id++,
      type: 'message',
      date: isoDate.slice(0, 19),
      date_unixtime: String(ts),
      from,
      from_id: fromId,
      text,
      text_entities: [],
      ...extra,
    });
  };

  const SASHA = 'Саша 🦊';
  const SASHA_ID = 'user10001';
  const ZHENYA = 'Женя';
  const ZHENYA_ID = 'user10002';

  // Seed funny scripted scenes across 2026
  const scenes: Array<() => void> = [
    () => {
      pushMsg(SASHA, SASHA_ID, '2026-01-01T01:14:00+03:00', 'С новым годом!! Мы реально встретили его с оливье в кровати?');
      pushMsg(ZHENYA, ZHENYA_ID, '2026-01-01T01:15:10+03:00', 'Это был наш план Б, просто он сразу стал планом А 😂', {
        reactions: [{ emoji: '❤', count: 1, recent: [{ from: SASHA, from_id: SASHA_ID }] }],
      });
      pushMsg(SASHA, SASHA_ID, '2026-01-01T01:15:42+03:00', 'Ахахахах ну факт, идеальный старт 2026 🥂');
    },
    () => {
      pushMsg(ZHENYA, ZHENYA_ID, '2026-02-14T19:40:00+03:00', 'Знаешь, я сегодня весь день ловил себя на мысли, как мне повезло с тобой ❤️');
      pushMsg(SASHA, SASHA_ID, '2026-02-14T19:41:05+03:00', 'Ой, ну всё, я растаял. Люблю тебя безумно 🫂', {
        reactions: [{ emoji: '🥰', count: 1, recent: [{ from: ZHENYA, from_id: ZHENYA_ID }] }],
      });
    },
    () => {
      pushMsg(SASHA, SASHA_ID, '2026-03-18T15:22:00+03:00', 'Я пошёл за хлебом, но случайно купил экстренный раф и два круассана');
      pushMsg(ZHENYA, ZHENYA_ID, '2026-03-18T15:22:35+03:00', 'Даже не удивляюсь. Хлеб ты забыл?');
      pushMsg(SASHA, SASHA_ID, '2026-03-18T15:22:50+03:00', 'Без комментариев 💀');
      pushMsg(ZHENYA, ZHENYA_ID, '2026-03-18T15:23:12+03:00', 'АХХАХАХАХ классика, неси сюда свой экстренный раф 😂');
    },
    () => {
      pushMsg(ZHENYA, ZHENYA_ID, '2026-04-09T23:55:00+03:00', 'Слушай, а если голуби на самом деле работают на ЖКХ и проверяют счётчики?');
      pushMsg(SASHA, SASHA_ID, '2026-04-09T23:55:48+03:00', 'Бро, ложись спать, у тебя завтра созвон в 9 утра хпхпхп', {
        reply_to_message_id: id - 1,
        reactions: [{ emoji: '😂', count: 1, recent: [{ from: ZHENYA, from_id: ZHENYA_ID }] }],
      });
    },
    () => {
      pushMsg(SASHA, SASHA_ID, '2026-05-21T16:10:00+03:00', 'Я сейчас покормлю копа');
      pushMsg(SASHA, SASHA_ID, '2026-05-21T16:10:12+03:00', '*кота');
      pushMsg(ZHENYA, ZHENYA_ID, '2026-05-21T16:10:35+03:00', 'Покорми копа, вдруг отпустит без штрафа ахахах 🤣', {
        reactions: [{ emoji: '💀', count: 1, recent: [{ from: SASHA, from_id: SASHA_ID }] }],
      });
    },
    () => {
      pushMsg(ZHENYA, ZHENYA_ID, '2026-06-15T02:38:00+03:00', 'Ты тоже ещё не спишь? Я нашёл билеты в Питер за копейки');
      pushMsg(SASHA, SASHA_ID, '2026-06-15T02:38:40+03:00', 'Не сплю! Это судьба, берём прямо сейчас, погналииии ААААААА');
      pushMsg(ZHENYA, ZHENYA_ID, '2026-06-15T02:39:15+03:00', 'Оруууу, мы реально в 3 ночи покупаем билеты на выходные 😂');
    },
    () => {
      const targetId = id;
      pushMsg(SASHA, SASHA_ID, '2026-08-04T18:05:00+03:00', 'Обещаю, сегодня буду максимально продуктивным и никаких сериалов');
      pushMsg(ZHENYA, ZHENYA_ID, '2026-08-04T21:40:00+03:00', 'Ну как там продуктивность? Выжил?', {
        reply_to_message_id: targetId,
      });
      pushMsg(SASHA, SASHA_ID, '2026-08-04T21:40:25+03:00', 'Мы с котом досмотрели четвёртый сезон и заказали пиццу. План Б сработал идеально.', {
        reactions: [{ emoji: '😂', count: 1, recent: [{ from: ZHENYA, from_id: ZHENYA_ID }] }],
      });
    },
    () => {
      pushMsg(ZHENYA, ZHENYA_ID, '2026-10-12T20:15:00+03:00', 'Спасибо тебе за этот год, серьёзно. Когда рядом есть ты, любой дедлайн и дождь переживаются в сто раз легче 🫂');
      pushMsg(SASHA, SASHA_ID, '2026-10-12T20:16:02+03:00', 'Ты лучший человек на планете, ценю тебя бесконечно ❤️');
    },
    () => {
      pushMsg(
        SASHA,
        SASHA_ID,
        '2026-10-18T14:30:00+03:00',
        'Я тут подумал о нашем 2026 годе и понял, что половина моих лучших воспоминаний — это просто наши случайные переписки среди рабочего дня, когда один кидает мем, а второй отвечает кружочком из очереди за кофе. Очень круто, что у нас есть этот маленький отдельный мир, где можно нести полную чушь, поддерживать друг друга в сложные дни и всегда знать, что на том конце экрана тебя поймут с полуслова.'
      );
    },
  ];

  scenes.forEach((fn) => fn());

  // Monthly activity weights (October & June peak)
  const monthTargets = [110, 95, 115, 105, 120, 175, 130, 145, 135, 220, 140, 115];
  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 21];

  const poolSasha = [
    'Ахахахах ну это вообще законно?? 😂',
    'Бро, срочно нужен экстренный раф иначе я не выживу ☕️',
    'Щас запишу кружочек, не могу напечатать',
    'Кстати погнали в кино вечером?',
    'Доброе утро, солнце! Как спалось?',
    'Ты где потерялся, во сколько встречаемся?',
    'План Б как обычно спас ситуацию хпхп',
    'Слушай, а ты видел этот мем? Ору с него уже минут десять 💀',
    'Ну ладно, я пошёл в зал, вечером созвон!',
    'Обожаю тебя, серьёзно ❤️',
    'Огонь, так и запишем 🔥',
    'Я сейчас дома, заказал суши и смотрю сериал',
    'Что думаешь насчёт поездки на выходные?',
    'Ой, я опять забыл ключи, ахах 🤣',
  ];

  const poolZhenya = [
    'Да ну, серьёзно?! Рассказывай давай 👀',
    'Ахахах я так и знал, что этим закончится 😂',
    'Подожди, это гениально или безумно?',
    'Давай после работы возьмём кофе и погуляем!',
    'Бро, ну ты легенда конечно 🤝',
    'Не спишь ещё? Я тут о жизни задумался 🌙',
    'Сколько времени? Офигеть, уже ночь на дворе',
    'Экстренный раф в студию срочно!',
    'Я уже выхожу, буду через 10 минут у метро',
    'Скучаю по тебе, скорее бы выходные 🫂',
    'Кек, это лучший план Б за весь год',
    'Кстати, ты поел сегодня вообще?',
    'Смотри какая смешная фотка с улицы 📸',
    'Люблю тебя, береги себя ❤️',
  ];

  const emojis = ['😂', '❤️', '🔥', '💀', '🫂', '✨', '👀', '☕️', '🤣', '😎'];

  // Deterministic pseudo-random generator
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let mIdx = 0; mIdx < 12; mIdx++) {
    const count = monthTargets[mIdx];
    const maxDay = monthDays[mIdx];
    const mStr = String(mIdx + 1).padStart(2, '0');

    for (let i = 0; i < count; i++) {
      // Cluster a spike on Oct 18 (day 18 of month 9)
      const day =
        mIdx === 9 && i < 42
          ? 18
          : Math.max(1, Math.min(maxDay, Math.floor(rand() * maxDay) + 1));
      const dStr = String(day).padStart(2, '0');

      // Realistic circadian hour curve: morning/afternoon/late night
      const rHour = rand();
      let hour = 14;
      if (rHour < 0.09) hour = Math.floor(rand() * 3); // 00..02
      else if (rHour < 0.24) hour = 9 + Math.floor(rand() * 3);
      else if (rHour < 0.62) hour = 12 + Math.floor(rand() * 6);
      else hour = 18 + Math.floor(rand() * 6);

      const min = Math.floor(rand() * 60);
      const sec = Math.floor(rand() * 60);
      const iso = `2026-${mStr}-${dStr}T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}+03:00`;

      const isSasha = rand() < 0.53;
      const from = isSasha ? SASHA : ZHENYA;
      const fromId = isSasha ? SASHA_ID : ZHENYA_ID;
      const pool = isSasha ? poolSasha : poolZhenya;

      const mediaRoll = rand();
      const extra: Partial<RawTelegramMessage> = {};
      let text: string | Array<string | { type: string; text: string }> =
        pool[Math.floor(rand() * pool.length)];

      if (mediaRoll < 0.045) {
        extra.media_type = 'voice_message';
        extra.duration_seconds = 12 + Math.floor(rand() * 48);
        text = '';
      } else if (mediaRoll < 0.1) {
        extra.media_type = 'video_message';
        extra.duration_seconds = 8 + Math.floor(rand() * 35);
        text = '';
      } else if (mediaRoll < 0.15) {
        extra.photo = `photos/photo_${id}.jpg`;
        text = rand() < 0.5 ? 'Глянь че нашёл 😂' : '';
      } else if (mediaRoll < 0.185) {
        extra.media_type = 'sticker';
        extra.sticker_emoji = emojis[Math.floor(rand() * emojis.length)];
        text = '';
      }

      if (rand() < 0.06) {
        extra.edited = iso;
      }
      if (rand() < 0.04) {
        extra.forwarded_from = rand() < 0.5 ? 'Мемы на каждый день' : 'Кино и Кофе';
      }
      if (rand() < 0.07) {
        extra.reactions = [
          {
            emoji: emojis[Math.floor(rand() * 5)],
            count: 1,
            recent: [{ from: isSasha ? ZHENYA : SASHA, from_id: isSasha ? ZHENYA_ID : SASHA_ID }],
          },
        ];
      }

      // Test array text entities occasionally
      if (typeof text === 'string' && text.length > 0 && rand() < 0.04) {
        text = [text, ' ', { type: 'custom_emoji', text: '🔥' }];
      }
      if (typeof text === 'string' && text.length > 8 && rand() < 0.035) {
        extra.edited = iso.slice(0, 19);
      }

      pushMsg(from, fromId, iso, text, extra);
    }
  }

  // Add a couple of Telegram calls as service events
  messages.push({
    id: id++,
    type: 'service',
    date: '2026-06-15T21:10:00',
    date_unixtime: String(Math.floor(Date.parse('2026-06-15T21:10:00+03:00') / 1000)),
    actor: SASHA,
    actor_id: SASHA_ID,
    action: 'phone_call',
    duration_seconds: 1420,
  });
  messages.push({
    id: id++,
    type: 'service',
    date: '2026-10-18T23:05:00',
    date_unixtime: String(Math.floor(Date.parse('2026-10-18T23:05:00+03:00') / 1000)),
    actor: ZHENYA,
    actor_id: ZHENYA_ID,
    action: 'phone_call',
    duration_seconds: 890,
  });

  messages.sort((a, b) => Number(a.date_unixtime) - Number(b.date_unixtime));

  return {
    name: 'Саша и Женя',
    type: 'personal_chat',
    id: 9992026,
    messages,
  };
}
