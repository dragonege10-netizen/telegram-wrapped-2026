import { useEffect, useRef, useState } from 'react';
import type {
  AnalysisConfig,
  ChatAnalyticsResult,
  CuratedMoment,
  Nomination,
  ParsedChatResult,
  PrivacyMode,
} from './types/wrapped';
import { runAnalyzeInWorker } from './workers/analysisClient';
import { SetupScreen } from './components/setup/SetupScreen';
import { MomentCurator } from './components/setup/MomentCurator';
import { StoryPlayer } from './components/story/StoryPlayer';
import { getFirstWordName, getSafePersonName } from './utils/formatters';
import {
  decodeWrappedFromShareHash,
  fetchShortShareById,
} from './share/shareWrapped';
import { extractLiveMediaHighlights } from './media/liveMediaLoader';

type AppStage = 'setup' | 'curate' | 'story';

function readEmbeddedShareWindow(): ChatAnalyticsResult | null {
  if (typeof window === 'undefined') return null;
  const embedded = (window as unknown as { __WRAPPED_SHARE__?: ChatAnalyticsResult })
    .__WRAPPED_SHARE__;
  if (embedded && typeof embedded.totalMessages === 'number') {
    return embedded;
  }
  return null;
}

export function App() {
  const defaultTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Moscow';

  const initialShared =
    typeof window !== 'undefined'
      ? readEmbeddedShareWindow() || decodeWrappedFromShareHash(window.location.hash)
      : null;

  const [stage, setStage] = useState<AppStage>(initialShared ? 'story' : 'setup');
  const [parsedChat, setParsedChat] = useState<ParsedChatResult | null>(null);
  const [config, setConfig] = useState<AnalysisConfig>(
    initialShared?.config ?? {
      personAId: '',
      personBId: '',
      personAName: 'Данил',
      personBName: 'Никита',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      timezone: defaultTz,
      privacyMode: 'full',
      relationshipMode: 'auto',
    }
  );
  const [analytics, setAnalytics] = useState<ChatAnalyticsResult | null>(initialShared);
  const [isSharedView, setIsSharedView] = useState<boolean>(Boolean(initialShared));
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const [loadingShared, setLoadingShared] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(new URLSearchParams(window.location.search).get('s'));
  });

  useEffect(() => {
    const shareId = new URLSearchParams(window.location.search).get('s');
    if (shareId) {
      void fetchShortShareById(shareId).then((loaded) => {
        if (loaded) {
          setConfig(loaded.config);
          setAnalytics(loaded);
          setIsSharedView(true);
          setStage('story');
        }
        setLoadingShared(false);
      });
    }

    const onHashChange = () => {
      const decoded = decodeWrappedFromShareHash(window.location.hash);
      if (decoded) {
        setConfig(decoded.config);
        setAnalytics(decoded);
        setIsSharedView(true);
        setStage('story');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleParsed = (parsed: ParsedChatResult, suggested: AnalysisConfig) => {
    setParsedChat(parsed);
    setConfig(suggested);
    setAnalytics(null);
    setIsSharedView(false);
  };

  const handleLoadedBundle = (bundleAnalytics: ChatAnalyticsResult) => {
    setParsedChat(null);
    setConfig(bundleAnalytics.config);
    setAnalytics(bundleAnalytics);
    setIsSharedView(true);
    setStage('story');
  };

  const handleCancelAnalyze = () => {
    analyzeAbortRef.current?.abort();
    analyzeAbortRef.current = null;
    setIsAnalyzing(false);
  };

  const handleProceedToCurate = async () => {
    if (!parsedChat || isAnalyzing) return;
    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;
    setIsAnalyzing(true);
    try {
      const result = await runAnalyzeInWorker(parsedChat, config, controller.signal);
      if (controller.signal.aborted) return;
      const liveMedia = await extractLiveMediaHighlights(
        parsedChat,
        config,
        result.peakDay.dateKey
      );
      if (controller.signal.aborted) return;
      setAnalytics({ ...result, liveMedia });
      setStage('curate');
    } catch {
      // Cancelled or failed silently; UI stays on setup
    } finally {
      if (analyzeAbortRef.current === controller) {
        analyzeAbortRef.current = null;
      }
      setIsAnalyzing(false);
    }
  };

  const handleUpdateLiveMedia = (nextMedia: ChatAnalyticsResult['liveMedia']) => {
    setAnalytics((prev) => (prev ? { ...prev, liveMedia: nextMedia } : prev));
  };

  const handleUpdateMoments = (curatedMoments: CuratedMoment[]) => {
    setAnalytics((prev) => (prev ? { ...prev, curatedMoments } : prev));
  };

  const handleUpdateNominations = (nominations: Nomination[]) => {
    setAnalytics((prev) => (prev ? { ...prev, nominations } : prev));
  };

  const handleChangePrivacyInStory = (nextMode: PrivacyMode) => {
    const nextConfig = { ...config, privacyMode: nextMode };
    setConfig(nextConfig);
    setAnalytics((prev) => {
      if (!prev) return prev;
      const nameA = getSafePersonName(nextConfig.personAName, 'A', nextMode);
      const nameB = getSafePersonName(nextConfig.personBName, 'B', nextMode);
      const shortA = getFirstWordName(nameA);
      const shortB = getFirstWordName(nameB);
      const mapAuthor = (id: string, fallback: string) => {
        if (id === prev.personA.id) return shortA;
        if (id === prev.personB.id) return shortB;
        return fallback;
      };

      const mapQuote = <T extends { authorId: string; authorName: string }>(
        q: T | undefined
      ): T | undefined => (q ? { ...q, authorName: mapAuthor(q.authorId, q.authorName) } : q);

      const mapLongest = (
        lm: ChatAnalyticsResult['longestMessage']
      ): ChatAnalyticsResult['longestMessage'] =>
        lm ? { ...lm, authorName: mapAuthor(lm.authorId, lm.authorName) } : null;

      return {
        ...prev,
        config: nextConfig,
        personA: { ...prev.personA, name: nameA, shortName: shortA },
        personB: { ...prev.personB, name: nameB, shortName: shortB },
        peakDay: {
          ...prev.peakDay,
          highlightQuote: mapQuote(prev.peakDay.highlightQuote),
        },
        nightTalks: {
          ...prev.nightTalks,
          nightInitiatorName:
            prev.personA.nightMessages >= prev.personB.nightMessages ? shortA : shortB,
          latestQuote: mapQuote(prev.nightTalks.latestQuote),
        },
        longestMessage: mapLongest(prev.longestMessage),
        phraseOfTheYear: prev.phraseOfTheYear
          ? {
              ...prev.phraseOfTheYear,
              sampleQuote: mapQuote(prev.phraseOfTheYear.sampleQuote),
            }
          : null,
        mainMemeOfTheYear: prev.mainMemeOfTheYear
          ? {
              ...prev.mainMemeOfTheYear,
              quote: mapQuote(prev.mainMemeOfTheYear.quote),
            }
          : null,
        curatedMoments: prev.curatedMoments.map((m) => ({
          ...m,
          lines: m.lines.map((l) => ({
            ...l,
            authorName: mapAuthor(l.authorId, l.authorName),
          })),
        })),
        nominations: prev.nominations.map((n) => ({
          ...n,
          winnerName: mapAuthor(n.winnerId, n.winnerName),
        })),
        liveMedia: prev.liveMedia
          ? {
              ...prev.liveMedia,
              photos: prev.liveMedia.photos.map((p) => ({
                ...p,
                authorName: mapAuthor(p.authorId, p.authorName),
              })),
              circles: prev.liveMedia.circles.map((c) => ({
                ...c,
                authorName: mapAuthor(c.authorId, c.authorName),
              })),
              voices: prev.liveMedia.voices.map((v) => ({
                ...v,
                authorName: mapAuthor(v.authorId, v.authorName),
              })),
            }
          : undefined,
      };
    });
  };

  if (loadingShared) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          background: '#0C0C0F',
          color: '#F3F0E8',
          display: 'grid',
          placeItems: 'center',
          fontFamily: 'var(--font-display)',
          fontSize: 18,
          fontWeight: 800,
        }}
      >
        Загружаем Telegram Wrapped 2026...
      </div>
    );
  }

  if (stage === 'curate' && analytics) {
    return (
      <MomentCurator
        analytics={analytics}
        onUpdateMoments={handleUpdateMoments}
        onUpdateNominations={handleUpdateNominations}
        onUpdateLiveMedia={handleUpdateLiveMedia}
        onBack={() => setStage('setup')}
        onLaunchStory={() => setStage('story')}
      />
    );
  }

  if (stage === 'story' && analytics) {
    return (
      <StoryPlayer
        analytics={analytics}
        isSharedView={isSharedView}
        onChangePrivacyMode={handleChangePrivacyInStory}
        onBackToCurator={() => {
          if (parsedChat) {
            setStage('curate');
          } else {
            if (window.location.hash) {
              history.replaceState(null, '', window.location.pathname + window.location.search);
            }
            setIsSharedView(false);
            setStage('setup');
          }
        }}
      />
    );
  }

  return (
    <SetupScreen
      parsedChat={parsedChat}
      config={config}
      isAnalyzing={isAnalyzing}
      onCancelAnalyze={handleCancelAnalyze}
      onParsed={handleParsed}
      onLoadedBundle={handleLoadedBundle}
      onUpdateConfig={setConfig}
      onProceedToCurate={handleProceedToCurate}
    />
  );
}

export default App;
