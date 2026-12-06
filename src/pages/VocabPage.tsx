import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/AppStore';
import { IconSearch, IconTrash } from '../components/icons';
import { relativeDays } from '../lib/date';

const MASTERY_LABELS = ['陌生', '眼熟', '认识', '掌握'];

type Filter = 'all' | '0' | '1' | '2' | '3';
type Sort = 'recent' | 'due';

export function VocabPage() {
  const { state, removeWord, setMastery } = useAppStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('recent');

  const dueCount = state.vocab.filter((item) => item.srs.due <= Date.now()).length;
  const masteredCount = state.vocab.filter((item) => item.mastery === 3).length;

  const list = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    const filtered = state.vocab.filter((item) => {
      const matchesQuery =
        !keyword ||
        item.word.toLowerCase().includes(keyword) ||
        item.zh.includes(keyword) ||
        item.articleTitle.toLowerCase().includes(keyword);
      const matchesFilter = filter === 'all' || item.mastery === Number(filter);
      return matchesQuery && matchesFilter;
    });
    return filtered.sort((a, b) =>
      sort === 'due' ? a.srs.due - b.srs.due : b.addedAt - a.addedAt,
    );
  }, [state.vocab, query, filter, sort]);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">Vocabulary</div>
          <h1 className="page-title">生词本</h1>
          <p className="page-sub">
            查词时加入的单词都会自动进入 SRS 复习队列。掌握度可以手动校准，复习结果也会反过来调整掌握度。
          </p>
        </div>
        <div className="row">
          <span className="pill">共 {state.vocab.length} 词</span>
          <span className="pill">待复习 {dueCount}</span>
          <span className="pill">已掌握 {masteredCount}</span>
        </div>
      </header>

      {state.vocab.length === 0 ? (
        <div className="empty card">
          <div className="empty-title">还没有生词</div>
          <p>去书架打开一篇文章，选中不认识的单词点击「加入生词本」即可。</p>
          <Link className="btn primary" to="/">
            去阅读
          </Link>
        </div>
      ) : (
        <>
          <div className="filter-bar">
            <div className="input search row" style={{ padding: '6px 10px' }}>
              <IconSearch width={14} height={14} />
              <input
                className="input"
                style={{ border: 0, padding: 0, background: 'transparent', flex: 1 }}
                placeholder="搜索单词、释义或来源文章"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>

            <div className="seg">
              {(['all', '0', '1', '2', '3'] as Filter[]).map((item) => (
                <button
                  key={item}
                  className={filter === item ? 'active' : ''}
                  onClick={() => setFilter(item)}
                >
                  {item === 'all' ? '全部' : MASTERY_LABELS[Number(item)]}
                </button>
              ))}
            </div>

            <div className="seg">
              <button className={sort === 'recent' ? 'active' : ''} onClick={() => setSort('recent')}>
                最近加入
              </button>
              <button className={sort === 'due' ? 'active' : ''} onClick={() => setSort('due')}>
                按到期
              </button>
            </div>

            <span className="muted" style={{ fontSize: 12, marginLeft: 'auto' }}>
              {list.length} 条结果
            </span>
          </div>

          <div className="vocab-list">
            {list.map((item) => {
              const overdue = item.srs.due <= Date.now();
              return (
                <div className="card vocab-row" key={item.id}>
                  <div className="vocab-main">
                    <div className="vocab-word">
                      <strong>{item.word}</strong>
                      <span className="vocab-phonetic">{item.phonetic}</span>
                      {item.pos && <span className="tag">{item.pos}</span>}
                    </div>
                    <div className="vocab-zh">{item.zh}</div>
                    <div className="vocab-src">
                      来自《{item.articleTitle}》 · {relativeDays(item.addedAt)}加入 · 已复习 {item.srs.reviews} 次
                    </div>
                  </div>

                  <div className="vocab-side">
                    <div className="mastery">
                      {MASTERY_LABELS.map((label, level) => (
                        <button
                          key={label}
                          className={item.mastery === level ? 'active' : ''}
                          onClick={() => setMastery(item.id, level as 0 | 1 | 2 | 3)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className={`due-label${overdue ? ' overdue' : ''}`}>
                      {overdue
                        ? '现在可复习'
                        : `下次复习：${new Date(item.srs.due).toLocaleDateString('zh-CN')}`}
                    </div>
                    <button
                      className="icon-btn"
                      aria-label={`删除 ${item.word}`}
                      onClick={() => {
                        if (window.confirm(`确定从生词本删除「${item.word}」？`)) removeWord(item.id);
                      }}
                    >
                      <IconTrash width={15} height={15} />
                    </button>
                  </div>

                  {item.contextSentence && (
                    <div className="vocab-context">{item.contextSentence}</div>
                  )}
                </div>
              );
            })}
          </div>

          {list.length === 0 && (
            <div className="empty">
              <div className="empty-title">没有匹配的生词</div>
              <p>换个关键词或掌握度筛选试试。</p>
            </div>
          )}

          {dueCount > 0 && (
            <div style={{ marginTop: 22 }}>
              <Link className="btn primary" to="/review">
                开始复习（{dueCount} 个到期）
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
