import type { ProgramReminder, SessionRecord } from "./models";
import { localDay } from "./statistics";

export const validTime = (time: unknown): time is string =>
  typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
export function dueReminders(reminders: ProgramReminder[], now: Date) {
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const key = `${localDay(now)}T${time}`;
  return reminders
    .filter(
      (r) => r.enabled && r.times.includes(time) && r.lastNotified !== key,
    )
    .map((r) => ({ reminder: r, key }));
}
export function dailyActivity(history: SessionRecord[], day: string) {
  const records = history.filter((r) => r.localDay === day);
  return {
    sessions: records.length,
    exercises: records.reduce((sum, r) => sum + r.completedExercises, 0),
    seconds: records.reduce((sum, r) => sum + r.activeSeconds, 0),
    records,
  };
}
