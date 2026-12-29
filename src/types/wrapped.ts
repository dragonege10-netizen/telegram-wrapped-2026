export type TextEntityType =
  | 'plain'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'code'
  | 'pre'
  | 'link'
  | 'text_link'
  | 'mention'
  | 'hashtag'
  | 'custom_emoji'
  | 'blockquote'
  | 'spoiler'
  | 'phone'
  | 'email'
  | string;

export interface RawTextEntity {
  type: TextEntityType;
  text: string;
  href?: string;
  document_id?: string;
}

export interface RawReaction {
  type?: string;
  count: number;
  emoji?: string;
  recent?: Array<{
    from?: string;
    from_id?: string;
    date?: string;
  }>;
}

export interface RawTelegramMessage {
  id: number;
  type: 'message' | 'service' | string;
  date: string;
  date_unixtime?: string | number;
  edited?: string;
  edited_unixtime?: string | number;
  from?: string;
  from_id?: string;
  actor?: string;
  actor_id?: string;
  action?: string;
  text?: string | Array<string | RawTextEntity>;
  text_entities?: RawTextEntity[];
  reply_to_message_id?: number;
  forwarded_from?: string;
  forwarded_from_id?: string;
  photo?: string;
  file?: string;
  thumbnail?: string;
  file_name?: string;
  media_type?:
    | 'voice_message'
    | 'video_message'
    | 'video_file'
    | 'sticker'
    | 'animation'
    | 'audio_file'
    | string;
  sticker_emoji?: string;
  duration_seconds?: number;
  reactions?: RawReaction[];
  location_information?: unknown;
  media_spoiler?: boolean;
}

export interface RawTelegramExport {
  name?: string;
  type?: string;
  id?: number;
  messages: RawTelegramMessage[];
}

export interface NormalizedMessage {
  id: number;
  authorId: string;
  authorName: string;
  timestampMs: number;
  /** Local date/time parts computed in user-selected timezone */
  year: number;
  monthIndex: number; // 0-11
  dayOfMonth: number; // 1-31
  dayOfWeek: number; // 0 (Sun) - 6 (Sat)
  hour: number; // 0-23
  minute: number; // 0-59
  dateKey: string; // YYYY-MM-DD in selected timezone
  monthKey: string; // YYYY-MM
  timeLabel: string; // HH:MM
  text: string;
  customEmojis: string[];
  hasLink: boolean;
  hasSpoiler: boolean;
  replyToId?: number;
  forwardedFrom?: string;
  isEdited: boolean;
  isPhoto: boolean;
  photoPath?: string;
  filePath?: string;
  thumbPath?: string;
  mediaType?: string;
  stickerEmoji?: string;
  durationSeconds: number;
  reactions: Array<{ emoji: string; count: number; byIds: string[] }>;
}

export interface NormalizedServiceEvent {
  id: number;
  timestampMs: number;
  dateKey: string;
  action: string;
  actorName?: string;
  durationSeconds?: number;
}

export interface ParticipantCandidate {
  id: string;
  rawName: string;
  messageCount: number;
}

export interface ParsedChatResult {
  chatName: string;
  chatType: string;
  totalRawMessages: number;
  participants: ParticipantCandidate[];
  messages: NormalizedMessage[];
  serviceEvents: NormalizedServiceEvent[];
  minTimestampMs: number;
  maxTimestampMs: number;
  sourceKind: 'json' | 'zip' | 'folder' | 'demo';
  hasMediaFiles?: boolean;
  resolveMediaBlob?: (relativePath: string) => Promise<Blob | null>;
  warnings: string[];
}

export type PrivacyMode = 'full' | 'anonymous' | 'no-quotes' | 'stats-only';
export type RelationshipMode = 'auto' | 'couple' | 'friends' | 'work';

export interface AnalysisConfig {
  personAId: string;
  personBId: string;
  personAName: string;
  personBName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  timezone: string; // IANA timezone
  privacyMode: PrivacyMode;
  relationshipMode?: RelationshipMode;
}

export interface ParticipantStats {
  id: string;
  name: string;
  shortName: string;
  messageCount: number;
  percentage: number;
  wordCount: number;
  charCount: number;
  avgWordsPerMsg: number;
  questionCount: number;
  voiceCount: number;
  voiceSeconds: number;
  videoCircleCount: number;
  videoCircleSeconds: number;
  photoCount: number;
  videoFileCount: number;
  stickerCount: number;
  gifCount: number;
  forwardedCount: number;
  editedCount: number;
  laughterCount: number;
  loveCount: number;
  nightMessages: number; // 00:00 - 05:59
  conversationStarts: number;
  burstCount: number; // sequences of 3+ consecutive messages within 60s
  maxBurstLength: number;
  medianReplySeconds: number | null;
  avgReplySeconds: number | null;
  topWords: Array<{ word: string; count: number }>;
  topBigrams: Array<{ phrase: string; count: number }>;
  topEmojis: Array<{ emoji: string; count: number }>;
  topAddresses: Array<{ term: string; count: number }>;
  reactionsGiven: number;
  reactionsReceived: number;
}

export interface QuoteLine {
  messageId: number;
  authorId: string;
  authorName: string;
  text: string;
  dateLabel: string;
  timeLabel: string;
  isReply?: boolean;
  reactionEmojis?: string[];
}

export interface CuratedMoment {
  id: string;
  category: 'dialogue' | 'inside_joke' | 'meme' | 'typo' | 'unexpected' | 'warm';
  title: string;
  subtitle: string;
  dateLabel: string;
  lines: QuoteLine[];
  contextNote: string;
  score: number;
  approved: boolean;
}

export interface Nomination {
  id: string;
  title: string;
  winnerId: string | 'both';
  winnerName: string;
  badgeEmoji: string;
  reason: string;
  evidenceStat: string;
  evidenceQuote?: string;
  approved: boolean;
}

export interface TopicStat {
  id: string;
  label: string;
  emoji: string;
  count: number;
  sharePercent: number;
  keywordsFound: string[];
  sampleQuote?: QuoteLine;
}

export interface StyleContrast {
  id: string;
  title: string;
  personALabel: string;
  personBLabel: string;
  detail: string;
}

export interface FunFact {
  id: string;
  emoji: string;
  headline: string;
  detail: string;
}

export interface LiveMediaPhoto {
  id: number;
  url: string;
  authorId: string;
  authorName: string;
  dateKey: string;
  dateLabel: string;
  caption?: string;
  reactionEmojis?: string[];
  reason: string;
  selected: boolean;
  isHero?: boolean;
}

export interface LiveMediaSticker {
  url: string;
  emoji: string;
  count: number;
}

export interface LiveMediaCircle {
  id: number;
  thumbUrl: string;
  videoUrl?: string;
  authorId: string;
  authorName: string;
  dateKey: string;
  dateLabel: string;
  durationSeconds: number;
  reactionEmojis?: string[];
  reason: string;
  selected: boolean;
}

export interface LiveMediaVoice {
  id: number;
  audioUrl: string;
  authorId: string;
  authorName: string;
  dateLabel: string;
  durationSeconds: number;
  reason?: string;
  selected: boolean;
}

export interface LiveMediaBundle {
  enabled: boolean;
  photos: LiveMediaPhoto[];
  stickers: LiveMediaSticker[];
  circles: LiveMediaCircle[];
  voices: LiveMediaVoice[];
}

export interface ChatAnalyticsResult {
  config: AnalysisConfig;
  resolvedRelationshipMode: 'couple' | 'friends' | 'work';
  periodStartLabel: string;
  periodEndLabel: string;
  isPartialYear: boolean;
  totalDaysInPeriod: number;
  activeDaysCount: number;
  heatmapYear: number;
  heatmapValues: number[]; // daily counts Jan 1..Dec 31

  totalMessages: number;
  totalWords: number;
  totalChars: number;
  totalMediaCount: number;
  totalVoiceAndCirclesSeconds: number;
  totalCallsCount: number;
  totalCallsSeconds: number;

  personA: ParticipantStats;
  personB: ParticipantStats;

  monthlyCounts: Array<{
    monthKey: string;
    label: string;
    shortLabel: string;
    total: number;
    personA: number;
    personB: number;
  }>;
  peakMonth: {
    monthKey: string;
    label: string;
    count: number;
    sharePercent: number;
  };

  hourlyCounts: Array<{
    hour: number;
    label: string;
    total: number;
    personA: number;
    personB: number;
  }>;
  peakHour: number;
  peakHourCount: number;
  timeArchetype: {
    title: string;
    description: string;
  };
  weekdayVsWeekend: {
    weekdayAvg: number;
    weekendAvg: number;
    busiestWeekdayLabel: string;
  };

  peakDay: {
    dateKey: string;
    dateLabel: string;
    total: number;
    personA: number;
    personB: number;
    highlightQuote?: QuoteLine;
  };

  longestStreak: {
    days: number;
    startDateLabel: string;
    endDateLabel: string;
  };

  longestMessage: {
    authorId: string;
    authorName: string;
    wordCount: number;
    charCount: number;
    dateLabel: string;
    excerpt: string;
  } | null;

  nightTalks: {
    totalNightMessages: number;
    sharePercent: number;
    latestMessageTime: string;
    latestMessageDate: string;
    latestQuote?: QuoteLine;
    nightInitiatorName: string;
  };

  topEmojis: Array<{ emoji: string; count: number }>;
  topStickerEmojis: Array<{ emoji: string; count: number }>;
  topReactions: Array<{ emoji: string; count: number }>;

  totalLaughterMessages: number;
  laughterSharePercent: number;
  topLaughStyle: string;

  totalLoveMessages: number;
  hasStrongLoveSignals: boolean;

  sharedCatchphrases: Array<{
    phrase: string;
    totalCount: number;
    personACount: number;
    personBCount: number;
    daysUsed: number;
    sampleQuote?: QuoteLine;
  }>;

  phraseOfTheYear: {
    phrase: string;
    count: number;
    daysUsed: number;
    explanation: string;
    sampleQuote?: QuoteLine;
  } | null;

  mainMemeOfTheYear: {
    title: string;
    count: number;
    explanation: string;
    quote?: QuoteLine;
  } | null;

  curatedMoments: CuratedMoment[];
  nominations: Nomination[];
  topics: TopicStat[];
  contrasts: StyleContrast[];
  funFacts: FunFact[];
  liveMedia?: LiveMediaBundle;
  archetypeTitle?: {
    tag: string;
    title: string;
    lines: string[];
  };
  methodologyNotes: Record<string, string>;
}

export interface StorySlideDescriptor {
  id: string;
  kind:
    | 'cover'
    | 'one-number'
    | 'year-heatmap'
    | 'total-messages'
    | 'quiz-guess'
    | 'who-talks-more'
    | 'words-written'
    | 'burst-and-tempo'
    | 'rhythm-clock'
    | 'peak-month'
    | 'peak-day'
    | 'night-talks'
    | 'speed-and-initiator'
    | 'voice-vs-circles'
    | 'edits-and-rewrites'
    | 'media-battle'
    | 'photo-gallery'
    | 'favorite-emojis'
    | 'dict-a'
    | 'dict-b'
    | 'phrase-of-year'
    | 'meme-and-typos'
    | 'funny-dialogues'
    | 'warm-moments'
    | 'topics'
    | 'contrasts'
    | 'nominations'
    | 'archetype-title'
    | 'fun-facts'
    | 'finale'
    | 'summary-poster';
  eyebrow: string;
  themeBg: string;
  themeFg: string;
  accent: string;
  itemIndex?: number;
}
