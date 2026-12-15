import { describe, expect, it, vi } from "vitest";
import { defaults, validateData } from "../services/storage";
import { homeProgram } from "./programs";
import { dailyActivity, dueReminders, validTime } from "./reminders";
import { reminderCalendar } from "../services/calendar";
import { keepScreenAwake } from "../services/wakeLock";
import type { ProgramReminder, SessionRecord } from "./models";
import { SessionEngine } from "./session";

const custom = (id: string) => ({
  id,
  name: id,
  custom: true,
  steps: [{ exerciseId: "blink" as const, enabled: true }],
});
describe("home preference and data migration", () => {
  it("retains heard guidance through recovery so repeated exercises stay quiet", () => {
    const engine = new SessionEngine(
      [{ exerciseId: "blink", duration: 30, speed: 1 }],
      "test",
      { id: "id", autoNext: true, countdown: false },
      () => 0,
    );
    engine.start();
    engine.markGuidance("intro:blink");
    engine.markGuidance("intro:blink");
    expect(engine.snapshot.guidanceHeard).toEqual(["intro:blink"]);
    const restored = SessionEngine.restore(engine.snapshot, () => 1000);
    expect(restored.snapshot.guidanceHeard).toEqual(["intro:blink"]);
    expect(restored.snapshot.status).toBe("PAUSED");
  });
  it("prefers a custom program and falls back safely after deletion", () => {
    const data = defaults();
    expect(homeProgram(data).id).toBe("quick");
    data.programs.push(custom("Morning"), custom("Evening"));
    expect(homeProgram(data).id).toBe("Morning");
    data.settings.homeProgramId = "Evening";
    expect(homeProgram(data).id).toBe("Evening");
    data.programs = data.programs.filter((p) => p.id !== "Evening");
    expect(homeProgram(data).id).toBe("Morning");
    data.programs = data.programs.filter((p) => !p.custom);
    expect(homeProgram(data).id).toBe("quick");
  });
  it("upgrades the original v1 data without losing settings, custom programs or history", () => {
    const legacy = JSON.parse(JSON.stringify(defaults("ru")));
    delete legacy.preferences.palming;
    delete legacy.reminders;
    for (const key of [
      "homeProgramId",
      "keepAwake",
      "metronome",
      "repeatGuidance",
    ])
      delete legacy.settings[key];
    legacy.preferences.blink.duration = 90;
    legacy.programs.push(custom("Mine"));
    const migrated = validateData(legacy);
    expect(migrated.preferences.blink.duration).toBe(90);
    expect(migrated.settings.language).toBe("ru");
    expect(migrated.programs.at(-1)?.name).toBe("Mine");
    expect(migrated.preferences.palming).toEqual({
      duration: 60,
      enabled: true,
    });
    expect(migrated.settings).toMatchObject({
      keepAwake: true,
      repeatGuidance: false,
      metronome: true,
    });
    expect(migrated.reminders).toEqual([]);
    expect(legacy.preferences.palming).toBeUndefined();
  });
  it("rejects malformed added preferences and invalid schedules", () => {
    const data = defaults();
    data.programs.push(custom("mine"));
    data.reminders = [
      { id: "r", programId: "mine", enabled: true, times: ["09:00", "18:00"] },
    ];
    expect(validateData(data).reminders).toEqual(data.reminders);
    for (const times of [["25:00"], ["9:00"], ["09:00", "09:00"], []])
      expect(() =>
        validateData({ ...data, reminders: [{ ...data.reminders[0], times }] }),
      ).toThrow();
    expect(() =>
      validateData({
        ...data,
        settings: { ...data.settings, keepAwake: "yes" },
      }),
    ).toThrow();
    expect(() =>
      validateData({
        ...data,
        reminders: [{ ...data.reminders[0], programId: "missing" }],
      }),
    ).toThrow();
  });
});
describe("schedules and daily counts", () => {
  const reminder: ProgramReminder = {
    id: "r",
    programId: "mine",
    enabled: true,
    times: ["09:00", "18:30"],
  };
  it("delivers each exact daily time once, including the next day", () => {
    expect(validTime("23:59")).toBe(true);
    expect(validTime("24:00")).toBe(false);
    const due = dueReminders([reminder], new Date(2026, 11, 7, 9, 0));
    expect(due).toHaveLength(1);
    const delivered = { ...reminder, lastNotified: due[0].key };
    expect(
      dueReminders([delivered], new Date(2026, 11, 7, 9, 0, 40)),
    ).toHaveLength(0);
    expect(
      dueReminders([delivered], new Date(2026, 11, 7, 18, 30)),
    ).toHaveLength(1);
    expect(dueReminders([delivered], new Date(2026, 11, 8, 9, 0))).toHaveLength(
      1,
    );
    expect(
      dueReminders(
        [{ ...reminder, enabled: false }],
        new Date(2026, 11, 7, 9, 0),
      ),
    ).toHaveLength(0);
    expect(dueReminders([reminder], new Date(2026, 11, 7, 9, 1))).toHaveLength(
      0,
    );
  });
  it("distinguishes multiple sessions from the number of completed exercises", () => {
    const base: SessionRecord = {
      id: "1",
      programId: "quick",
      completedAt: "2026-12-07T09:00:00Z",
      localDay: "2026-12-07",
      activeSeconds: 120,
      plannedSeconds: 120,
      completedExercises: 3,
      totalExercises: 3,
    };
    expect(
      dailyActivity(
        [base, { ...base, id: "2", completedExercises: 2, activeSeconds: 60 }],
        "2026-12-07",
      ),
    ).toMatchObject({ sessions: 2, exercises: 5, seconds: 180 });
    expect(dailyActivity([base], "2026-12-06").sessions).toBe(0);
  });
  it("exports recurring calendar alerts with links and safe UTF-8 line folding", () => {
    const calendar = reminderCalendar(
      reminder,
      "Отдых; " + "глаза".repeat(35),
      "https://frolovmo.github.io/EyeGym/#program/mine",
      new Date(2026, 11, 7, 10),
    );
    expect(calendar.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(calendar.match(/RRULE:FREQ=DAILY/g)).toHaveLength(2);
    expect(calendar).toContain("DTSTART:20261208T090000");
    expect(calendar).toContain("DTSTART:20261207T183000");
    expect(calendar).toContain("TRIGGER:PT0S");
    expect(calendar).toContain(
      "URL:https://frolovmo.github.io/EyeGym/#program/mine",
    );
    for (const line of calendar.split("\r\n"))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(calendar.replace(/\r\n /g, "")).toContain("Отдых\\;");
  });
});
describe("screen wake lock lifecycle", () => {
  it("releases an acquired lock on cleanup", async () => {
    const doc = Object.assign(new EventTarget(), { hidden: false });
    const lock = Object.assign(new EventTarget(), {
      released: false,
      release: vi.fn(async () => {}),
    });
    const request = vi.fn(async () => lock);
    const state = vi.fn();
    vi.stubGlobal("document", doc);
    vi.stubGlobal("navigator", { wakeLock: { request } });
    try {
      const cleanup = keepScreenAwake(state);
      await Promise.resolve();
      expect(state).toHaveBeenCalledWith("active");
      cleanup();
      expect(lock.release).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("handles rejection and late resolution without leaking a lock", async () => {
    vi.stubGlobal(
      "document",
      Object.assign(new EventTarget(), { hidden: false }),
    );
    vi.stubGlobal("navigator", {
      wakeLock: {
        request: vi.fn(async () => {
          throw new Error("denied");
        }),
      },
    });
    const state = vi.fn();
    let cleanup = keepScreenAwake(state);
    await Promise.resolve();
    await Promise.resolve();
    expect(state).toHaveBeenCalledWith("unavailable");
    cleanup();
    const lock = Object.assign(new EventTarget(), {
      release: vi.fn(async () => {}),
    });
    vi.stubGlobal("navigator", {
      wakeLock: { request: vi.fn(async () => lock) },
    });
    cleanup = keepScreenAwake(state);
    cleanup();
    await Promise.resolve();
    expect(lock.release).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});
