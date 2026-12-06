import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/AppStore';
import { articles } from '../data/articles';
import { analyzeDifficulty } from '../lib/difficulty';
import {
  buildMonthMatrix,
  formatDuration,
  lastNDays,
  monthLabel,
  streakOf,
} from '../lib/date';
import { IconFlame } from '../components/icons';

const MASTERY_LABELS = ['陌生', '眼熟', '认识', '掌握'];

export function StatsPage() {
  const { state } = useAppStore();
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });

  const totalSeconds = Object.values(state.days).reduce((sum, day) => sum + day.seconds, 0);
  const dueCount = state.vocab.filter((item) => item.srs.due <= Date.now()).length;
  const streak = streakOf(state.days);

  const totalReviews = state.vocab.reduce((sum, item) => sum + item.srs.reviews, 0);
  const totalCorrect = state.vocab.reduce((sum, item) => sum + item.srs.correct, 0);
  const accuracy = totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : null;

  const cells = useMemo(() => buildMonthMatrix(cursor.year, cursor.month), [cursor]);
  const days14 = useMemo(() => lastNDays(14), []);
  const maxSeconds = Math.max(60, ...days14.map((key) => state.days[key]?.seconds ?? 0));

  const masteryCounts = [0, 1, 2, 3].map(
    (level) => state.vocab.filter((item) => item.mastery === level).length,
  );
  const vocabTotal = Math.max(state.vocab.length, 1);

  const shiftMonth = (delta: number) => {
    const date = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: date.getFullYear(), month: date.getMonth() });
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">Progress</div>
          <h1 className="page-title">学习统计</h1>
          <p className="page-sub">阅读时长、打卡日历、生词掌握度与复习正确率，全部来自本地记录。</p>
        </div>
        <span className="pill">今日待复习 {dueCount}</span>
      </header>

      <div className="stat-grid">
        <div className="card stat-card">
          <span className="stat-label">连续打卡</span>
          <span className="stat-value row" style={{ gap: 8 }}>
            {streak}
            <IconFlame width={20} height={20} style={{ color: 'var(--warm)' }} />
          </span>
          <span className="stat-label">天</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">累计阅读</span>
          <span className="stat-value">{formatDuration(totalSeconds)}</span>
          <span className="stat-label">按可见阅读时间累计</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">生词总数</span>
          <span className="stat-value">{state.vocab.length}</span>
          <span className="stat-label">已复习 {totalReviews} 次</span>
        </div>
        <div className="card stat-card">
          <span className="stat-label">复习正确率</span>
          <span className="stat-value">{accuracy === null ? '—' : `${accuracy}%`}</span>
          <span className="stat-label">「记得 / 熟练」占比</span>
        </div>
      </div>

      <div className="analytics">
        <section className="card panel">
          <div className="panel-head">
            <h2 className="panel-title">打卡日历</h2>
            <div className="row" style={{ gap: 4 }}>
              <button className="btn sm ghost" onClick={() => shiftMonth(-1)}>
                ‹
              </button>
              <span style={{ fontSize: 12, minWidth: 92, textAlign: 'center' }}>
                {monthLabel(cursor.year, cursor.month)}
              </span>
              <button className="btn sm ghost" onClick={() => shiftMonth(1)}>
                ›
              </button>
            </div>
          </div>

          <div className="cal-head">
            {['一', '二', '三', '四', '五', '六', '日'].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="cal-grid">
            {cells.map((cell) => {
              const log = state.days[cell.key];
              const seconds = log?.seconds ?? 0;
              const level = log ? (seconds < 120 ? 1 : seconds < 420 ? 2 : 3) : 0;
              return (
                <div
                  key={cell.key}
                  className={`cal-cell${cell.inMonth ? '' : ' out'}${cell.isToday ? ' today' : ''}`}
                  data-level={level > 0 ? level : undefined}
                  title={
                    log
                      ? `${cell.key} · 阅读 ${formatDuration(seconds)} · 新增 ${log.words} 词`
                      : cell.key
                  }
                >
                  {cell.day}
                </div>
              );
            })}
          </div>

          <div className="row" style={{ marginTop: 12, fontSize: 10.5, color: 'var(--muted)' }}>
            <span>少</span>
            <i style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--surface-2)' }} />
            <i style={{ width: 12, height: 12, borderRadius: 3, background: 'color-mix(in srgb, var(--accent) 22%, var(--surface))' }} />
            <i style={{ width: 12, height: 12, borderRadius: 3, background: 'color-mix(in srgb, var(--accent) 45%, var(--surface))' }} />
            <i style={{ width: 12, height: 12, borderRadius: 3, background: 'color-mix(in srgb, var(--accent) 72%, var(--surface))' }} />
            <span>多</span>
          </div>
        </section>

        <section className="card panel">
          <div className="panel-head">
            <h2 className="panel-title">掌握度分布</h2>
            <span className="progress-label">{state.vocab.length} 词</span>
          </div>
          <div className="mastery-bars">
            {MASTERY_LABELS.map((label, level) => {
              const count = masteryCounts[level];
              return (
                <div className="mastery-line" key={label}>
                  <span>{label}</span>
                  <div className="mastery-track">
                    <span style={{ width: `${Math.round((count / vocabTotal) * 100)}%` }} />
                  </div>
                  <span>{count}</span>
                </div>
              );
            })}
          </div>

          <div className="divider" style={{ margin: '18px 0' }} />

          <div className="about-list">
            <div>
              <span>本周新增生词</span>
              <strong>
                {days14
                  .slice(-7)
                  .reduce((sum, key) => sum + (state.days[key]?.words ?? 0), 0)}
              </strong>
            </div>
            <div>
              <span>已完成文章</span>
              <strong>{Object.values(state.reading).filter((item) => item.finished).length} / {articles.length}</strong>
            </div>
            <div>
              <span>待复习词数</span>
              <strong>{dueCount}</strong>
            </div>
          </div>
        </section>
      </div>

      <div className="analytics" style={{ marginTop: 18 }}>
        <section className="card panel">
          <div className="panel-head">
            <h2 className="panel-title">最近 14 天阅读时长</h2>
            <span className="progress-label">单位：分钟</span>
          </div>
          <div className="bars">
            {days14.map((key) => {
              const seconds = state.days[key]?.seconds ?? 0;
              const height = Math.max(2, Math.round((seconds / maxSeconds) * 100));
              return (
                <div className="bar-col" key={key} title={`${key} · ${formatDuration(seconds)}`}>
                  <div className="bar" style={{ height: `${height}%`, opacity: seconds ? 0.9 : 0.25 }} />
                  <span>{Number(key.slice(8))}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card panel">
          <div className="panel-head">
            <h2 className="panel-title">文章进度</h2>
          </div>
          <div className="reading-list">
            {articles.map((article) => {
              const reading = state.reading[article.id];
              const report = analyzeDifficulty(article);
              return (
                <div className="reading-line" key={article.id}>
                  <div className="reading-line-head">
                    <strong>{article.title}</strong>
                    <span className="difficulty-badge" data-level={report.level}>
                      {report.level}
                    </span>
                  </div>
                  <div className="progress">
                    <span style={{ width: `${Math.round((reading?.progress ?? 0) * 100)}%` }} />
                  </div>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span className="progress-label">
                      {reading?.finished ? '已完成' : `${Math.round((reading?.progress ?? 0) * 100)}%`}
                    </span>
                    <Link className="btn sm ghost" to={`/read/${article.id}`}>
                      {reading?.progress ? '继续' : '阅读'}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
