const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;

function parts(date: string): [number, number, number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error(`日期格式不正确：${date}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function weekday(date: string): string {
  const [year, month, day] = parts(date);
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

export function formatDate(date: string, withWeekday = false): string {
  const [, month, day] = parts(date);
  const base = `${month} 月 ${day} 日`;
  return withWeekday ? `${base} · ${weekday(date)}` : base;
}

export function formatShortDate(date: string): string {
  const [, month, day] = parts(date);
  return `${month}/${day}`;
}

export function formatDateRange(start: string, end: string): string {
  const [sy, sm, sd] = parts(start);
  const [ey, em, ed] = parts(end);
  if (sy === ey) return `${sy} 年 ${sm} 月 ${sd} 日—${em} 月 ${ed} 日`;
  return `${sy} 年 ${sm} 月 ${sd} 日—${ey} 年 ${em} 月 ${ed} 日`;
}

export function enumerateDates(start: string, end: string): string[] {
  const [sy, sm, sd] = parts(start);
  const [ey, em, ed] = parts(end);
  const cursor = new Date(Date.UTC(sy, sm - 1, sd));
  const last = new Date(Date.UTC(ey, em - 1, ed));
  const dates: string[] = [];
  while (cursor <= last) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}
