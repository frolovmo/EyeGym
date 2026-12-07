import type { ProgramReminder } from "../core/models";
import { validTime } from "../core/reminders";

const escapeText = (text: string) =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
const dateTime = (date: Date) =>
  `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}${String(date.getMinutes()).padStart(2, "0")}00`;
// RFC 5545 requires CRLF and physical lines of at most 75 UTF-8 octets.
function fold(line: string) {
  const encoder = new TextEncoder();
  let part = "",
    size = 0;
  const lines: string[] = [];
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (size + bytes > 75) {
      lines.push(part);
      part = " ";
      size = 1;
    }
    part += character;
    size += bytes;
  }
  lines.push(part);
  return lines.join("\r\n");
}
export function reminderCalendar(
  reminder: ProgramReminder,
  name: string,
  url: string,
  now = new Date(),
): string {
  if (
    !reminder.enabled ||
    !reminder.times.length ||
    !reminder.times.every(validTime)
  )
    throw new Error("Invalid calendar schedule");
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EyeGym//Daily Breaks//EN",
    "CALSCALE:GREGORIAN",
  ];
  for (const time of reminder.times) {
    const [hours, minutes] = time.split(":").map(Number);
    const start = new Date(now);
    start.setHours(hours, minutes, 0, 0);
    if (start <= now) start.setDate(start.getDate() + 1);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${encodeURIComponent(reminder.id)}-${time.replace(":", "")}@eyegym`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${dateTime(start)}`,
      "DURATION:PT5M",
      "RRULE:FREQ=DAILY",
      `SUMMARY:${escapeText("EyeGym · " + name)}`,
      `DESCRIPTION:${escapeText(name + "\n" + url)}`,
      `URL:${url}`,
      "BEGIN:VALARM",
      "TRIGGER:PT0S",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText("EyeGym · " + name)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
