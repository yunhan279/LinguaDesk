export function dayKey(timestamp = Date.now()): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDayKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} 秒`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} 小时 ${rest} 分` : `${hours} 小时`;
}

export function relativeDays(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return '今天';
  if (days === 1) return '昨天';
  return `${days} 天前`;
}

export interface CalendarCell {
  key: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
}

/** 生成 6 × 7 的月历矩阵，周一为一周起点 */
export function buildMonthMatrix(year: number, month: number): CalendarCell[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = dayKey();
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(year, month, 1 - offset + i);
    const inMonth = date.getMonth() === month;
    cells.push({
      key: dayKey(date.getTime()),
      day: date.getDate(),
      inMonth,
      isToday: dayKey(date.getTime()) === today,
    });
  }
  void daysInMonth;
  return cells;
}

export function streakOf(days: Record<string, unknown>, now = Date.now()): number {
  let cursor = new Date(now);
  let streak = 0;
  // 今天没有记录时，允许从昨天开始计算，避免「今天还没读」直接清零
  if (!days[dayKey(cursor.getTime())]) {
    cursor = new Date(cursor.getTime() - 86400000);
  }
  while (days[dayKey(cursor.getTime())]) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86400000);
  }
  return streak;
}

export function lastNDays(n: number, now = Date.now()): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    result.push(dayKey(now - i * 86400000));
  }
  return result;
}

export function monthLabel(year: number, month: number): string {
  return `${year} 年 ${month + 1} 月`;
}
