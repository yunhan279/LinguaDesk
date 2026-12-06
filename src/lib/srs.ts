import type { SrsState } from '../types';

export const MINUTE = 60 * 1000;
export const DAY = 24 * 60 * MINUTE;

export type ReviewQuality = 0 | 1 | 2 | 3;

export function createSrs(now = Date.now()): SrsState {
  return { due: now, interval: 0, ease: 2.5, reviews: 0, correct: 0, lapses: 0 };
}

export function reviewSrs(state: SrsState, quality: ReviewQuality, now = Date.now()): SrsState {
  const next: SrsState = { ...state, reviews: state.reviews + 1 };
  const ease = Math.min(2.8, Math.max(1.3, next.ease));

  if (quality === 0) {
    next.interval = 0;
    next.ease = Math.max(1.3, ease - 0.2);
    next.lapses += 1;
    next.due = now + 10 * MINUTE;
    return next;
  }

  if (quality === 1) {
    next.interval = next.interval <= 1 ? 1 : Math.max(1, Math.round(next.interval * 1.2));
    next.ease = Math.max(1.3, ease - 0.05);
    next.due = now + next.interval * DAY;
    return next;
  }

  if (quality === 2) {
    next.interval = next.interval <= 0 ? 2 : Math.max(1, Math.round(next.interval * ease));
    next.interval = Math.min(180, next.interval);
    next.ease = ease;
    next.correct += 1;
    next.due = now + next.interval * DAY;
    return next;
  }

  next.interval = next.interval <= 0 ? 4 : Math.max(2, Math.round(next.interval * ease * 1.3));
  next.interval = Math.min(240, next.interval);
  next.ease = Math.min(2.8, ease + 0.1);
  next.correct += 1;
  next.due = now + next.interval * DAY;
  return next;
}

export function isDue(state: SrsState, now = Date.now()): boolean {
  return state.due <= now;
}

export function describeInterval(state: SrsState): string {
  if (state.interval <= 0) return '待复习';
  if (state.interval === 1) return '1 天后';
  return `${state.interval} 天后`;
}

export const QUALITY_LABELS: { quality: ReviewQuality; label: string; hint: string }[] = [
  { quality: 0, label: '忘记了', hint: '10 分钟后再来' },
  { quality: 1, label: '有点模糊', hint: '明天再见' },
  { quality: 2, label: '记得', hint: '按间隔拉长' },
  { quality: 3, label: '很熟练', hint: '跳到更远' },
];
