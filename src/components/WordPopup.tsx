import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Article, ContextExplanation } from '../types';
import { lookup } from '../lib/text';
import { explainLocally } from '../lib/context';
import { explainWithLlm } from '../lib/storage';
import { useAppStore } from '../store/AppStore';
import { IconPlus, IconSpark } from './icons';

interface Rect {
  left: number;
  top: number;
  bottom: number;
  width: number;
}

interface WordPopupProps {
  term: string;
  sentence: string;
  article: Article;
  rect: Rect;
  onClose: () => void;
  onExplainSentence: () => void;
}

function highlight(sentence: string, term: string): ReactNode[] {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = sentence.split(new RegExp(`(${escaped})`, 'ig'));
  return parts.map((part, index) =>
    part.toLowerCase() === term.toLowerCase() ? <mark key={index}>{part}</mark> : <span key={index}>{part}</span>,
  );
}

export function WordPopup({ term, sentence, article, rect, onClose, onExplainSentence }: WordPopupProps) {
  const { state, addWord } = useAppStore();
  const [tab, setTab] = useState<'base' | 'ai'>('base');
  const [explanation, setExplanation] = useState<ContextExplanation | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [added, setAdded] = useState(false);

  const result = useMemo(() => lookup(term), [term]);
  const inVocab = state.vocab.some((item) => item.id === (result.lemma || result.query));

  useEffect(() => {
    setTab('base');
    setExplanation(null);
    setLoading(false);
    setAiError('');
    setAdded(false);
  }, [term]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const runExplanation = () => {
    setTab('ai');
    const local = explainLocally(term, sentence);
    setExplanation(local);
    setAiError('');
    const { ai } = state.settings;
    if (!ai.enabled || !ai.apiKey.trim()) return;
    setLoading(true);
    explainWithLlm(ai, term, sentence, article.title)
      .then((remote) => setExplanation(remote))
      .catch((error: unknown) =>
        setAiError(error instanceof Error ? `${error.message}，已回退到离线规则引擎` : '在线 AI 请求失败，已回退离线引擎'),
      )
      .finally(() => setLoading(false));
  };

  const handleAdd = () => {
    const status = addWord({ term, entry: result.entry, article, sentence });
    if (status === 'added') {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1600);
    }
  };

  const width = Math.min(372, window.innerWidth - 24);
  const left = Math.min(
    Math.max(12, rect.left + rect.width / 2 - width / 2),
    Math.max(12, window.innerWidth - width - 12),
  );
  const spaceBelow = window.innerHeight - rect.bottom;
  const style =
    spaceBelow > 330
      ? { left, top: rect.bottom + 12 }
      : { left, top: Math.max(12, rect.top - 340) };

  return (
    <div className="popup" style={style} role="dialog" aria-label={`${term} 的查词卡片`}>
      <div className="popup-head">
        <div>
          <div className="popup-word">{result.entry?.word ?? result.query}</div>
          <div className="popup-phonetic">
            {result.entry?.phonetic ?? '离线词库未收录'} · {result.entry?.level ?? '—'}
          </div>
        </div>
        <button className="popup-close" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </div>

      <div className="tabs">
        <button className={tab === 'base' ? 'active' : ''} onClick={() => setTab('base')}>
          基础释义
        </button>
        <button className={tab === 'ai' ? 'active' : ''} onClick={runExplanation}>
          AI 语境解析
        </button>
      </div>

      {tab === 'base' && (
        <>
          {result.entry ? (
            <div className="popup-senses">
              {result.entry.senses.map((sense) => (
                <div key={sense.zh}>
                  <span className="popup-sense-pos">{sense.pos}</span>
                  {sense.zh}
                </div>
              ))}
              {result.lemma !== result.query && (
                <div className="popup-phonetic">原形：{result.lemma}</div>
              )}
            </div>
          ) : (
            <div className="popup-unknown">
              离线词库暂未收录「{term}」。仍可加入生词本，并通过 AI 语境解析了解它在句中的成分。
            </div>
          )}
        </>
      )}

      {tab === 'ai' && (
        <div className="ai-box">
          {explanation ? (
            <>
              <div className="ai-row">
                <b>词形还原</b>
                {explanation.lemma}
                <span className="ai-source" data-source={explanation.source}>
                  {explanation.source === 'llm' ? '在线 AI' : '离线规则引擎'}
                </span>
              </div>
              <div className="ai-row">
                <b>句中角色</b>
                {explanation.role}
              </div>
              <div className="ai-row">
                <b>语境义</b>
                {explanation.sense}
              </div>
              {explanation.collocation && (
                <div className="ai-row">
                  <b>常见搭配</b>
                  {explanation.collocation}
                </div>
              )}
              <div className="ai-note">{explanation.note}</div>
              {loading && <div className="loading">正在请求在线 AI 复核</div>}
              {aiError && <div className="ai-note">{aiError}</div>}
            </>
          ) : (
            <div className="loading">正在分析上下文</div>
          )}
        </div>
      )}

      <div className="popup-sentence">{highlight(sentence, result.query)}</div>

      <div className="popup-actions">
        <button className="btn primary" onClick={handleAdd} disabled={inVocab}>
          <IconPlus width={14} height={14} />
          {inVocab ? '已在生词本' : added ? '已加入' : '加入生词本'}
        </button>
        <button className="btn ghost" onClick={onExplainSentence}>
          <IconSpark width={14} height={14} />
          解析本句
        </button>
      </div>
    </div>
  );
}
