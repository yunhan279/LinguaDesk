import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { articleById, articles } from '../data/articles';
import { analyzeDifficulty } from '../lib/difficulty';
import { splitSentences, requestSentence, wordsOf } from '../lib/text';
import { useAppStore } from '../store/AppStore';
import { useSpeech } from '../hooks/useSpeech';
import { WordPopup } from '../components/WordPopup';
import { SentencePanel } from '../components/SentencePanel';
import { IconBack, IconPause, IconPlay, IconStop } from '../components/icons';

interface PopupState {
  term: string;
  sentence: string;
  rect: { left: number; top: number; bottom: number; width: number };
}

const THEME_LABEL: Record<string, string> = { paper: '纸张', sepia: '护眼', dark: '深色' };

export function ReaderPage() {
  const { articleId } = useParams();
  const article = articleById(articleId);
  const { state, recordReading, updateSettings } = useAppStore();
  const speech = useSpeech();

  const difficulty = useMemo(() => (article ? analyzeDifficulty(article) : null), [article]);
  const paragraphs = useMemo(
    () => (article ? article.content.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean) : []),
    [article],
  );

  const savedReading = article ? state.reading[article.id] : undefined;
  const [progress, setProgress] = useState(savedReading?.progress ?? 0);
  const [finished, setFinished] = useState(savedReading?.finished ?? false);
  const [popup, setPopup] = useState<PopupState | null>(null);
  const [sentencePanel, setSentencePanel] = useState<string | null>(null);
  const [showHints, setShowHints] = useState(false);
  const [toast, setToast] = useState('');

  const bodyRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(progress);
  const restoredFor = useRef<string | null>(null);
  progressRef.current = progress;

  const settings = state.settings;

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  }, []);

  // 切换文章时重置本篇的阅读状态
  useEffect(() => {
    const saved = article ? state.reading[article.id] : undefined;
    setProgress(saved?.progress ?? 0);
    setFinished(saved?.finished ?? false);
    setPopup(null);
    setSentencePanel(null);
    // 仅在 articleId 变化时重置，阅读过程中的 state 更新不应覆盖当前进度
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article?.id]);

  // 恢复上次阅读位置
  useEffect(() => {
    if (!article || restoredFor.current === article.id) return;
    restoredFor.current = article.id;
    const saved = state.reading[article.id]?.progress ?? 0;
    if (saved <= 0.04 || saved >= 0.96) {
      window.scrollTo({ top: 0 });
      return;
    }
    const element = bodyRef.current;
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY;
    const target = top + saved * element.scrollHeight - window.innerHeight * 0.35;
    window.scrollTo({ top: Math.max(0, target) });
    notify(`已恢复到上次阅读位置（${Math.round(saved * 100)}%）`);
  }, [article?.id, state.reading, notify]);

  // 滚动进度
  useEffect(() => {
    if (!article) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const element = bodyRef.current;
        if (!element) return;
        const top = element.getBoundingClientRect().top + window.scrollY;
        const scrollable = Math.max(element.scrollHeight - window.innerHeight + 240, 1);
        const value = Math.min(1, Math.max(0, (window.scrollY - top + 240) / scrollable));
        setProgress(value);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [article?.id]);

  // 阅读时长：每 10 秒落一次盘，刷新/离开页面也不丢
  useEffect(() => {
    if (!article) return;
    const id = article.id;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      recordReading(id, progressRef.current, 10);
    }, 10000);
    return () => {
      window.clearInterval(timer);
      recordReading(id, progressRef.current, 0);
    };
  }, [article?.id, recordReading]);

  // 读完自动打卡
  useEffect(() => {
    if (!article || finished) return;
    if (progress >= 0.97) {
      setFinished(true);
      recordReading(article.id, 1, 0, true);
      notify('已完成本篇阅读，打卡已记录');
    }
  }, [progress, article?.id, finished, recordReading, notify]);

  // 滚动时关闭查词卡，避免位置错位
  useEffect(() => {
    if (!popup) return;
    const close = () => setPopup(null);
    window.addEventListener('scroll', close, { passive: true, once: true });
    return () => window.removeEventListener('scroll', close);
  }, [popup]);

  const handleMouseUp = () => {
    window.setTimeout(() => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) {
        setPopup(null);
        return;
      }
      const text = selection.toString().trim();
      if (!/[A-Za-z]/.test(text)) return;
      if (wordsOf(text).length > 6 || text.length > 48) return;

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (!rect.width) return;

      const container = range.startContainer;
      const element =
        container.nodeType === Node.TEXT_NODE
          ? container.parentElement
          : (container as HTMLElement);
      const paragraphEl = element?.closest('p');
      const paragraphText = paragraphEl?.textContent ?? text;
      const offset = Math.max(0, paragraphText.indexOf(text));
      const { sentence } = requestSentence(paragraphText, offset);

      setSentencePanel(null);
      setPopup({
        term: text,
        sentence: sentence || text,
        rect: { left: rect.left, top: rect.top, bottom: rect.bottom, width: rect.width },
      });
    }, 0);
  };

  const longestSentenceOf = (paragraph: string): string | null => {
    const sentences = splitSentences(paragraph);
    if (sentences.length === 0) return null;
    const longest = sentences.reduce((a, b) => (wordsOf(a).length >= wordsOf(b).length ? a : b));
    return wordsOf(longest).length >= 22 ? longest : null;
  };

  if (!article || !difficulty) {
    return (
      <div className="page">
        <div className="empty">
          <div className="empty-title">没有找到这篇文章</div>
          <Link className="btn primary" to="/">
            返回书架
          </Link>
        </div>
      </div>
    );
  }

  const currentIndex = articles.findIndex((item) => item.id === article.id);
  const nextArticle = articles[currentIndex + 1] ?? null;

  const adjustFont = (delta: number) =>
    updateSettings({ fontSize: Math.min(28, Math.max(15, settings.fontSize + delta)) });
  const adjustLine = (delta: number) =>
    updateSettings({ lineHeight: Math.min(2.4, Math.max(1.5, Number((settings.lineHeight + delta).toFixed(1)))) });

  const toggleSpeech = () => {
    if (!speech.supported) {
      notify('当前浏览器不支持语音朗读');
      return;
    }
    if (speech.status === 'speaking') speech.pause();
    else if (speech.status === 'paused') speech.resume();
    else speech.speak(article.content.replace(/\s+/g, ' '));
  };

  return (
    <div className="reader">
      <div className="reading-progress">
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>

      <div className="reader-toolbar">
        <Link className="btn ghost sm" to="/">
          <IconBack width={14} height={14} />
          书架
        </Link>

        <div className="tool-group" title="字号">
          <button className="icon-btn" onClick={() => adjustFont(-1)} aria-label="减小字号">
            A-
          </button>
          <span className="tool-label">{settings.fontSize}</span>
          <button className="icon-btn" onClick={() => adjustFont(1)} aria-label="增大字号">
            A+
          </button>
        </div>

        <div className="tool-group" title="行距">
          <button className="icon-btn" onClick={() => adjustLine(-0.1)} aria-label="减小行距">
            ≡
          </button>
          <span className="tool-label">{settings.lineHeight.toFixed(1)}</span>
          <button className="icon-btn" onClick={() => adjustLine(0.1)} aria-label="增大行距">
            ≣
          </button>
        </div>

        <button className="btn ghost sm" onClick={toggleSpeech} disabled={!speech.supported}>
          {speech.status === 'speaking' ? <IconPause width={13} height={13} /> : <IconPlay width={13} height={13} />}
          {speech.status === 'speaking' ? '暂停' : speech.status === 'paused' ? '继续' : '朗读'}
        </button>
        {speech.status !== 'idle' && (
          <button className="icon-btn" onClick={speech.stop} aria-label="停止朗读">
            <IconStop width={14} height={14} />
          </button>
        )}

        <button
          className={`btn ghost sm${showHints ? ' primary' : ''}`}
          onClick={() => setShowHints((value) => !value)}
        >
          长难句
        </button>

        <span className="spacer" />
        <span className="tool-label">{THEME_LABEL[settings.theme]}</span>
      </div>

      <header className="reader-header">
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <span className="difficulty-badge" data-level={difficulty.level}>
            {difficulty.label}
          </span>
          {article.tags.map((tag) => (
            <span className="tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>

        <h1 className="reader-title">{article.title}</h1>
        <p className="reader-sub">{article.subtitle}</p>
        <div className="reader-meta">
          <span>{article.author}</span>
          <span>·</span>
          <span>{article.publishDate}</span>
          <span>·</span>
          <span>{difficulty.wordCount} 词</span>
          <span>·</span>
          <span>{article.license}</span>
        </div>

        {settings.showDifficultyHints && (
          <div className="difficulty-panel">
            <strong>难度评估：{difficulty.label}</strong>
            {difficulty.reasons.map((reason) => (
              <span key={reason}>{reason}</span>
            ))}
            <span>评分 {difficulty.score.toFixed(2)}（本地计算）</span>
          </div>
        )}
      </header>

      <div
        className="reader-body"
        ref={bodyRef}
        onMouseUp={handleMouseUp}
        style={{ fontSize: settings.fontSize, lineHeight: settings.lineHeight }}
      >
        {paragraphs.map((paragraph, index) => {
          const longest = showHints ? longestSentenceOf(paragraph) : null;
          return (
            <p key={index}>
              {paragraph}{' '}
              {longest && (
                <button
                  className="sentence-action"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setPopup(null);
                    setSentencePanel(longest);
                  }}
                >
                  长难句解析
                </button>
              )}
            </p>
          );
        })}
      </div>

      {finished && (
        <div className="finish-banner">
          <span>本篇已完成，生词可在复习页按间隔重复巩固。</span>
          <Link className="btn primary sm" to="/review">
            去复习
          </Link>
        </div>
      )}

      <footer className="reader-footer">
        <span>
          来源：{article.source} · {article.license} · 原创英文写作，仅用于学习演示
        </span>
        <div className="row">
          {!finished && (
            <button
              className="btn sm"
              onClick={() => {
                setFinished(true);
                recordReading(article.id, 1, 0, true);
                notify('已标记为读完');
              }}
            >
              标记为已读
            </button>
          )}
          {nextArticle ? (
            <Link className="btn sm" to={`/read/${nextArticle.id}`}>
              下一篇：{nextArticle.title}
            </Link>
          ) : (
            <Link className="btn sm" to="/">
              回到书架
            </Link>
          )}
        </div>
      </footer>

      {popup && (
        <WordPopup
          term={popup.term}
          sentence={popup.sentence}
          article={article}
          rect={popup.rect}
          onClose={() => setPopup(null)}
          onExplainSentence={() => {
            setSentencePanel(popup.sentence);
            setPopup(null);
          }}
        />
      )}

      {sentencePanel && (
        <SentencePanel sentence={sentencePanel} onClose={() => setSentencePanel(null)} />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
