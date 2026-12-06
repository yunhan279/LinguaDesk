import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { VocabItem } from '../types';
import { useAppStore } from '../store/AppStore';
import { QUALITY_LABELS, type ReviewQuality } from '../lib/srs';

export function ReviewPage() {
  const { state, reviewWord } = useAppStore();
  const [queue, setQueue] = useState<VocabItem[]>(() =>
    state.vocab
      .filter((item) => item.srs.due <= Date.now())
      .sort((a, b) => a.srs.due - b.srs.due),
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState({ weak: 0, strong: 0 });

  const current = queue[index];
  const done = index >= queue.length;

  const refreshQueue = () => {
    setQueue(
      state.vocab
        .filter((item) => item.srs.due <= Date.now())
        .sort((a, b) => a.srs.due - b.srs.due),
    );
    setIndex(0);
    setFlipped(false);
    setTally({ weak: 0, strong: 0 });
  };

  const rate = useCallback(
    (quality: ReviewQuality) => {
      if (!current) return;
      reviewWord(current.id, quality);
      setTally((prev) => ({
        weak: prev.weak + (quality < 2 ? 1 : 0),
        strong: prev.strong + (quality >= 2 ? 1 : 0),
      }));
      setFlipped(false);
      setIndex((value) => value + 1);
    },
    [current, reviewWord],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!current) return;
      if (event.code === 'Space') {
        event.preventDefault();
        setFlipped((value) => !value);
        return;
      }
      if (!flipped) return;
      const map: Record<string, ReviewQuality> = { '1': 0, '2': 1, '3': 2, '4': 3 };
      const quality = map[event.key];
      if (quality !== undefined) rate(quality);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, flipped, rate]);

  const nextDue = state.vocab.length
    ? new Date(Math.min(...state.vocab.map((item) => item.srs.due)))
    : null;

  if (queue.length === 0) {
    return (
      <div className="page">
        <header className="page-head">
          <div>
            <div className="eyebrow">Spaced Repetition</div>
            <h1 className="page-title">复习</h1>
            <p className="page-sub">基于 SM-2 的简化间隔重复算法，根据你的熟悉程度动态调整下次复习时间。</p>
          </div>
        </header>
        <div className="empty card">
          <div className="empty-title">当前没有到期的单词</div>
          <p>
            {nextDue
              ? `下一次复习提醒：${nextDue.toLocaleString('zh-CN')}`
              : '先在阅读中积累几个生词吧。'}
          </p>
          <div className="row">
            <Link className="btn primary" to="/">
              去阅读
            </Link>
            <Link className="btn" to="/vocab">
              查看生词本
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="page">
        <div className="review-wrap">
          <div className="card empty">
            <div className="empty-title">本轮复习完成</div>
            <p>
              记得 {tally.strong} 个，需要加强 {tally.weak} 个。
              系统已按你的反馈安排下一次复习时间。
            </p>
            <div className="row">
              <button className="btn primary" onClick={refreshQueue}>
                检查新到期单词
              </button>
              <Link className="btn" to="/vocab">
                返回生词本
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">Spaced Repetition</div>
          <h1 className="page-title">复习</h1>
          <p className="page-sub">先回忆，再翻面。按 1–4 评分，或用空格翻卡。</p>
        </div>
        <span className="pill">
          {index + 1} / {queue.length}
        </span>
      </header>

      <div className="review-wrap">
        <div className="review-meter">
          {queue.map((item, i) => (
            <span key={item.id} className={i < index ? 'done' : ''} />
          ))}
        </div>

        <div
          className={`flashcard${flipped ? ' flipped' : ''}`}
          onClick={() => setFlipped((value) => !value)}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter') setFlipped((value) => !value);
          }}
        >
          <div className="flashcard-inner">
            <div className="flash-face">
              <div className="flash-word">{current.word}</div>
              <div className="flash-phonetic">{current.phonetic || '—'}</div>
              <div className="flash-hint">点击卡片显示释义 · 空格翻面</div>
            </div>
            <div className="flash-face flash-back">
              <div className="flash-back-word">
                {current.word}
                <span className="vocab-phonetic">{current.phonetic}</span>
              </div>
              <div className="flash-senses">
                {current.pos && <span className="popup-sense-pos">{current.pos}</span>}
                {current.zh}
              </div>
              {current.contextSentence && (
                <div className="flash-context">{current.contextSentence}</div>
              )}
              <div className="flash-meta">
                来自《{current.articleTitle}》 · 已复习 {current.srs.reviews} 次 · 当前间隔 {current.srs.interval} 天
              </div>
            </div>
          </div>
        </div>

        {flipped ? (
          <div className="quality-grid">
            {QUALITY_LABELS.map((item) => (
              <button key={item.quality} onClick={() => rate(item.quality)}>
                {item.label}
                <span>{item.hint}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="review-foot">
            <span>提示：先在心里说出释义，再翻面核对。</span>
            <span>空格翻面</span>
          </div>
        )}
      </div>
    </div>
  );
}
