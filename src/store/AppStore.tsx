import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AiConfig, AppState, Article, DictEntry, Settings } from '../types';
import { createInitialState, defaultSettings, loadState, saveState, clearState } from '../lib/storage';
import { dayKey } from '../lib/date';
import { createSrs, reviewSrs, type ReviewQuality } from '../lib/srs';
import { lookup } from '../lib/text';

interface AddWordPayload {
  term: string;
  entry: DictEntry | null;
  article: Article;
  sentence: string;
}

interface AppStoreValue {
  state: AppState;
  addWord: (payload: AddWordPayload) => 'added' | 'exists';
  removeWord: (id: string) => void;
  setMastery: (id: string, level: 0 | 1 | 2 | 3) => void;
  reviewWord: (id: string, quality: ReviewQuality) => void;
  recordReading: (articleId: string, progress: number, secondsDelta: number, finished?: boolean) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  updateAiConfig: (patch: Partial<AiConfig>) => void;
  importState: (next: AppState) => void;
  resetAll: () => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());

  useEffect(() => {
    saveState(state);
    document.documentElement.dataset.theme = state.settings.theme;
  }, [state]);

  const addWord = useCallback<AppStoreValue['addWord']>(
    (payload) => {
      const result = lookup(payload.term);
      const id = result.lemma || result.query;
      if (state.vocab.some((item) => item.id === id)) return 'exists';
      setState((prev) => {
        if (prev.vocab.some((item) => item.id === id)) return prev;
        const entry = payload.entry ?? result.entry;
        const today = dayKey();
        const day = prev.days[today] ?? { seconds: 0, words: 0, articles: 0 };
        return {
          ...prev,
          vocab: [
            {
              id,
              word: entry?.word ?? result.query,
              phonetic: entry?.phonetic ?? '',
              pos: entry?.senses.map((sense) => sense.pos).join(' / ') ?? '',
              zh: entry?.senses.map((sense) => sense.zh).join('；') ?? '待补充释义',
              articleId: payload.article.id,
              articleTitle: payload.article.title,
              contextSentence: payload.sentence,
              mastery: 0,
              addedAt: Date.now(),
              srs: createSrs(),
            },
            ...prev.vocab,
          ],
          days: {
            ...prev.days,
            [today]: { ...day, words: day.words + 1 },
          },
        };
      });
      return 'added';
    },
    [state.vocab],
  );

  const removeWord = useCallback<AppStoreValue['removeWord']>((id) => {
    setState((prev) => ({ ...prev, vocab: prev.vocab.filter((item) => item.id !== id) }));
  }, []);

  const setMastery = useCallback<AppStoreValue['setMastery']>((id, level) => {
    setState((prev) => ({
      ...prev,
      vocab: prev.vocab.map((item) => (item.id === id ? { ...item, mastery: level } : item)),
    }));
  }, []);

  const reviewWord = useCallback<AppStoreValue['reviewWord']>((id, quality) => {
    setState((prev) => ({
      ...prev,
      vocab: prev.vocab.map((item) => {
        if (item.id !== id) return item;
        const nextMastery =
          quality >= 2
            ? (Math.min(3, item.mastery + 1) as 0 | 1 | 2 | 3)
            : (Math.max(0, item.mastery - 1) as 0 | 1 | 2 | 3);
        return { ...item, mastery: nextMastery, srs: reviewSrs(item.srs, quality) };
      }),
    }));
  }, []);

  const recordReading = useCallback<AppStoreValue['recordReading']>(
    (articleId, progress, secondsDelta, finished) => {
      setState((prev) => {
        const previous = prev.reading[articleId];
        const nextFinished = finished ?? previous?.finished ?? false;
        const today = dayKey();
        const day = prev.days[today] ?? { seconds: 0, words: 0, articles: 0 };
        const justFinished = nextFinished && !previous?.finished;
        return {
          ...prev,
          reading: {
            ...prev.reading,
            [articleId]: {
              articleId,
              progress: Math.max(previous?.progress ?? 0, Math.min(1, Math.max(0, progress))),
              finished: nextFinished,
              lastReadAt: Date.now(),
              seconds: (previous?.seconds ?? 0) + secondsDelta,
            },
          },
          days: {
            ...prev.days,
            [today]: {
              seconds: day.seconds + secondsDelta,
              words: day.words,
              articles: day.articles + (justFinished ? 1 : 0),
            },
          },
        };
      });
    },
    [],
  );

  const updateSettings = useCallback<AppStoreValue['updateSettings']>((patch) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const updateAiConfig = useCallback<AppStoreValue['updateAiConfig']>((patch) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ai: { ...prev.settings.ai, ...patch } },
    }));
  }, []);

  const importState = useCallback<AppStoreValue['importState']>((next) => {
    setState({
      version: 1,
      vocab: next.vocab ?? [],
      reading: next.reading ?? {},
      days: next.days ?? {},
      settings: {
        ...defaultSettings,
        ...(next.settings ?? {}),
        ai: { ...defaultSettings.ai, ...(next.settings?.ai ?? {}) },
      },
    });
  }, []);

  const resetAll = useCallback(() => {
    clearState();
    setState({ ...createInitialState(), settings: { ...defaultSettings } });
  }, []);

  const value = useMemo<AppStoreValue>(
    () => ({
      state,
      addWord,
      removeWord,
      setMastery,
      reviewWord,
      recordReading,
      updateSettings,
      updateAiConfig,
      importState,
      resetAll,
    }),
    [
      state,
      addWord,
      removeWord,
      setMastery,
      reviewWord,
      recordReading,
      updateSettings,
      updateAiConfig,
      importState,
      resetAll,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const context = useContext(AppStoreContext);
  if (!context) {
    throw new Error('useAppStore 必须在 AppStoreProvider 内部使用');
  }
  return context;
}
