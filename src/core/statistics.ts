import type { SessionRecord } from "./models";
export function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function dayBefore(day: string) {
  const date = new Date(day + "T12:00:00");
  date.setDate(date.getDate() - 1);
  return localDay(date);
}
export function statistics(history: SessionRecord[], today = localDay()) {
  const days = [...new Set(history.map((s) => s.localDay))].sort();
  const daySet = new Set(days);
  let current = 0;
  let cursor = daySet.has(today) ? today : dayBefore(today);
  while (daySet.has(cursor)) {
    current++;
    cursor = dayBefore(cursor);
  }
  let longest = 0,
    run = 0,
    previous = "";
  for (const day of days) {
    run = dayBefore(day) === previous ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  return {
    current,
    longest,
    seconds: history.reduce((sum, s) => sum + s.activeSeconds, 0),
    sessions: history.length,
    days: daySet,
  };
}
