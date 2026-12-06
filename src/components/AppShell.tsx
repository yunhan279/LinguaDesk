import { NavLink } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAppStore } from '../store/AppStore';
import { streakOf } from '../lib/date';
import {
  IconBook,
  IconBookmark,
  IconCards,
  IconChart,
  IconFlame,
  IconGear,
} from './icons';

const NAV = [
  { to: '/', label: '书架', icon: IconBook, end: true },
  { to: '/vocab', label: '生词本', icon: IconBookmark },
  { to: '/review', label: '复习', icon: IconCards },
  { to: '/stats', label: '统计', icon: IconChart },
  { to: '/settings', label: '设置', icon: IconGear },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { state } = useAppStore();
  const dueCount = state.vocab.filter((item) => item.srs.due <= Date.now()).length;
  const streak = streakOf(state.days);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">L</div>
          <div>
            <div className="brand-name">LinguaDesk</div>
            <div className="brand-sub">外刊精读工作台</div>
          </div>
        </div>

        <nav className="nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <item.icon />
              <span>{item.label}</span>
              {item.to === '/review' && dueCount > 0 && (
                <span className="nav-badge">{dueCount > 99 ? '99+' : dueCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="side-foot">
          <div className="streak-chip">
            <IconFlame width={16} height={16} />
            <span>
              连续打卡 <strong>{streak}</strong> 天
            </span>
          </div>
          <div className="side-note">所有数据保存在本地浏览器，无需登录，可随时导出。</div>
        </div>
      </aside>

      <main className="main">{children}</main>

      <nav className="mobile-nav">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <item.icon />
            <span>{item.label}</span>
            {item.to === '/review' && dueCount > 0 && (
              <span className="nav-badge">{dueCount > 99 ? '99+' : dueCount}</span>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
