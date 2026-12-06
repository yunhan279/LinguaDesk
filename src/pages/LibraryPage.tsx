import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { articles } from '../data/articles';
import { analyzeDifficulty } from '../lib/difficulty';
import { useAppStore } from '../store/AppStore';

export function LibraryPage() {
  const { state } = useAppStore();
  const reports = useMemo(
    () => new Map(articles.map((article) => [article.id, analyzeDifficulty(article)])),
    [],
  );
  const finishedCount = articles.filter((article) => state.reading[article.id]?.finished).length;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">Reading Desk</div>
          <h1 className="page-title">今天的精读，从一篇外刊开始</h1>
          <p className="page-sub">
            选中任意单词即可查词、加入生词本，并用间隔复习（SRS）把它们真正记住。
            内置文章均为本项目原创英文写作，离线可读，无需任何账号。
          </p>
        </div>
        <div className="row">
          <span className="pill">已读 {finishedCount} / {articles.length}</span>
          <span className="pill">生词 {state.vocab.length}</span>
        </div>
      </header>

      <div className="library-grid">
        {articles.map((article) => {
          const report = reports.get(article.id)!;
          const reading = state.reading[article.id];
          const progress = reading?.progress ?? 0;
          const cta = reading?.finished ? '再读一遍' : progress > 0.02 ? '继续阅读' : '开始阅读';

          return (
            <article className="card article-card" key={article.id}>
              <div className="article-card-head">
                <span className="difficulty-badge" data-level={report.level}>
                  {report.label}
                </span>
                <span className="progress-label">{report.wordCount} 词 · 约 {Math.max(2, Math.round(report.wordCount / 180))} 分钟</span>
              </div>

              <h2 className="article-title">{article.title}</h2>
              <p className="article-sub">{article.subtitle}</p>

              <div className="article-meta">
                {article.tags.map((tag) => (
                  <span className="tag" key={tag}>
                    {tag}
                  </span>
                ))}
                {reading?.finished && <span className="pill">已完成</span>}
              </div>

              <div>
                <div className="progress">
                  <span style={{ width: `${Math.round(progress * 100)}%` }} />
                </div>
                <div className="progress-label" style={{ marginTop: 6 }}>
                  {progress > 0 ? `阅读进度 ${Math.round(progress * 100)}%` : '尚未开始'}
                </div>
              </div>

              <div className="article-foot">
                <span className="progress-label">{article.publishDate}</span>
                <Link className="btn primary" to={`/read/${article.id}`}>
                  {cta}
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <div className="difficulty-panel" style={{ marginTop: 26 }}>
        <strong>难度标注怎么来的？</strong>
        <span>
          每篇文章会按平均句长、长难词占比、从句引导词密度实时计算 B1 / B2 / C1，
          评分明细可在阅读页顶部查看；不使用任何外部评测接口。
        </span>
      </div>
    </div>
  );
}
