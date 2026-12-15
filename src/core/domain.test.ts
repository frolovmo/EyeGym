import { describe, expect, it } from "vitest";
import { exerciseAvailable, programAvailable } from "../config/features";
import { exerciseIds } from "./models";
import {
  exercises,
  phase,
  presets,
  resolveProgram,
  seconds,
  trajectory,
  validDuration,
} from "./exercises";
import { SessionEngine } from "./session";
import { dayBefore, localDay, statistics } from "./statistics";
import {
  addRecord,
  defaults,
  loadData,
  saveData,
  validateData,
} from "../services/storage";
import type { SessionRecord } from "./models";
import en from "../i18n/en.json";
import ru from "../i18n/ru.json";

function fixture(count = 2, autoNext = true) {
  let now = 0;
  const engine = new SessionEngine(
    Array.from({ length: count }, () => ({
      exerciseId: "blink" as const,
      duration: 10,
      speed: 1,
    })),
    "test",
    { id: "session", countdown: false, autoNext },
    () => now,
  );
  const advance = (ms: number) => {
    now += ms;
    engine.tick();
  };
  engine.start();
  engine.instructionDone();
  return { engine, advance };
}
describe("exercise configuration", () => {
  it("defines unique exercises and exact default program totals", () => {
    expect(new Set(exercises.map((e) => e.id)).size).toBe(14);
    expect(presets.map((p) => seconds(resolveProgram(p, defaults())))).toEqual(
      [120, 300, 300, 600, 120].map((duration, i) =>
        programAvailable(presets[i]) ? duration : 0,
      ),
    );
    for (const e of exercises) expect(validDuration(e.duration)).toBe(true);
  });
  it("resolves inclusion and duration/speed overrides without mutating preferences", () => {
    const data = defaults();
    data.preferences.blink.duration = 80;
    data.settings.speed = 1.5;
    const program = {
      id: "test",
      steps: [
        { exerciseId: "blink" as const, enabled: true },
        { exerciseId: "focus" as const, enabled: false },
      ],
    };
    expect(resolveProgram(program, data)).toEqual([
      { exerciseId: "blink", duration: 80, speed: 1.5 },
    ]);
    expect(
      resolveProgram(
        {
          ...program,
          steps: [
            { exerciseId: "blink", enabled: true, duration: 50, speed: 0.5 },
          ],
        },
        data,
      )[0],
    ).toEqual({ exerciseId: "blink", duration: 50, speed: 0.5 });
    data.preferences.blink.enabled = false;
    expect(resolveProgram(program, data)).toEqual([]);
    expect(
      exercises
        .filter((e) => e.massage)
        .every((e) => !data.preferences[e.id].enabled),
    ).toBe(true);
  });
  it.each([0, -1, 9, 601, 30.5, NaN, Infinity])(
    "rejects invalid duration %s",
    (n) => expect(validDuration(n)).toBe(false),
  );
  it("keeps every trajectory within safe bounds including small viewports", () => {
    for (const id of exerciseIds)
      for (const [w, h] of [
        [320, 180],
        [1000, 500],
        [20, 20],
      ])
        for (let time = 0; time < 60; time += 0.13) {
          const { x, y } = trajectory(id, time, 2, w, h, 60);
          expect(Math.abs(x)).toBeLessThanOrEqual(Math.max(0, w / 2 - 54));
          expect(Math.abs(y)).toBeLessThanOrEqual(Math.max(0, h / 2 - 54));
        }
  });
  it("moves continuously and reverses circular direction", () => {
    const a = trajectory("circle", 2, 1, 320, 200, 28),
      b = trajectory("circle", 2.001, 1, 320, 200, 28),
      reverse = trajectory("circle", 2, 1, 320, 200, 28, true);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.2);
    expect(a.x).toBeCloseTo(-reverse.x);
    expect(a.y).toBeCloseTo(reverse.y);
    expect(phase("focus", 0)).toBe("near");
    expect(phase("focus", 10)).toBe("far");
  });
});
describe("session timing and state machine", () => {
  it("uses elapsed timestamps across irregular frame intervals and excludes pause time", () => {
    const { engine, advance } = fixture();
    advance(1111);
    advance(2222);
    expect(engine.snapshot.elapsedMs).toBe(3333);
    engine.pause();
    advance(50000);
    expect(engine.snapshot.activeMs).toBe(3333);
    engine.resume();
    advance(6667);
    expect(engine.snapshot.index).toBe(1);
    expect(engine.snapshot.status).toBe("PREPARING");
    engine.instructionDone();
    advance(10000);
    expect(engine.snapshot.status).toBe("COMPLETED");
    expect(engine.snapshot.activeMs).toBe(20000);
  });
  it("does not consume instruction time or overflow the next exercise after a delayed tick", () => {
    let now = 0;
    const engine = new SessionEngine(
      [{ exerciseId: "blink", duration: 10, speed: 1 }],
      "test",
      { id: "id", countdown: true, autoNext: true },
      () => now,
    );
    engine.start();
    now += 9000;
    engine.tick();
    expect(engine.snapshot.countdownMs).toBe(3000);
    engine.instructionDone();
    now += 1500;
    engine.tick();
    expect(engine.snapshot.countdownMs).toBe(1500);
    engine.pause();
    now += 10000;
    engine.resume();
    now += 1500;
    engine.tick();
    expect(engine.snapshot.status).toBe("RUNNING");
    expect(engine.snapshot.elapsedMs).toBe(0);
    now += 15000;
    engine.tick();
    expect(engine.snapshot.activeMs).toBe(10000);
  });
  it("requires explicit resume after recovery and preserves frozen steps", () => {
    const { engine, advance } = fixture();
    advance(4000);
    const saved = engine.snapshot;
    const recovered = SessionEngine.restore(saved, () => 50000);
    saved.steps[0].duration = 100;
    recovered.tick();
    expect(recovered.snapshot.status).toBe("PAUSED");
    expect(recovered.snapshot.elapsedMs).toBe(4000);
    expect(recovered.snapshot.steps[0].duration).toBe(10);
    recovered.resume();
    expect(recovered.snapshot.status).toBe("RUNNING");
  });
  it("supports restart, previous, skip and manual transitions", () => {
    const { engine, advance } = fixture(2, false);
    advance(2000);
    engine.restart();
    expect(engine.snapshot.elapsedMs).toBe(0);
    expect(engine.snapshot.activeMs).toBe(2000);
    engine.instructionDone();
    advance(10000);
    expect(engine.snapshot.status).toBe("PAUSED");
    expect(engine.snapshot.index).toBe(1);
    engine.previous();
    expect(engine.snapshot.index).toBe(0);
    engine.next();
    engine.resume();
    engine.instructionDone();
    advance(10000);
    expect(engine.snapshot.status).toBe("COMPLETED");
  });
  it("all skips do not produce a completed session; completion is terminal", () => {
    const { engine } = fixture(1);
    engine.next();
    expect(engine.snapshot.status).toBe("CANCELLED");
    engine.restart();
    engine.resume();
    expect(engine.snapshot.status).toBe("CANCELLED");
    const { engine: other, advance } = fixture(1);
    advance(10000);
    const saved = other.snapshot;
    other.tick();
    other.next();
    other.cancel();
    expect(other.snapshot).toEqual(saved);
  });
});
const record = (id: string, day: string): SessionRecord => ({
  id,
  programId: "quick",
  completedAt: day + "T12:00:00.000Z",
  localDay: day,
  activeSeconds: 120,
  plannedSeconds: 120,
  completedExercises: 3,
  totalExercises: 3,
});
describe("persistence and statistics", () => {
  it("round-trips preferences and custom programs; catches unavailable storage", () => {
    const data = defaults("ru-RU");
    data.programs.push({
      id: "custom",
      name: "My break",
      custom: true,
      steps: [{ exerciseId: "temple", enabled: true, duration: 45 }],
    });
    expect(validateData(JSON.parse(JSON.stringify(data)))).toEqual(data);
    expect(
      loadData({
        getItem() {
          throw new Error("blocked");
        },
      }).failed,
    ).toBe(true);
    expect(
      saveData(
        {
          setItem() {
            throw new Error("full");
          },
        },
        data,
      ),
    ).toBe(false);
  });
  it("rejects invalid imports atomically", () => {
    for (const mutate of [
      (d: ReturnType<typeof defaults>) => {
        d.version = 2 as 1;
      },
      (d: ReturnType<typeof defaults>) => {
        d.preferences.blink.duration = 0;
      },
      (d: ReturnType<typeof defaults>) => {
        d.settings.volume = Infinity;
      },
      (d: ReturnType<typeof defaults>) => {
        d.programs[0].steps[0].exerciseId = "unknown" as "blink";
      },
    ]) {
      const data = defaults();
      mutate(data);
      expect(() => validateData(data)).toThrow();
    }
    expect(() =>
      validateData({
        ...defaults(),
        history: [record("same", "2026-12-01"), record("same", "2026-12-01")],
      }),
    ).toThrow();
  });
  it("deduplicates records and computes calendar streaks including yesterday and month boundaries", () => {
    const history = [
      record("a", "2026-11-29"),
      record("b", "2026-11-30"),
      record("c", "2026-12-01"),
      record("d", "2026-12-01"),
    ];
    expect(addRecord(history, history[0])).toBe(history);
    expect(statistics(history, "2026-12-02")).toMatchObject({
      current: 3,
      longest: 3,
      sessions: 4,
      seconds: 480,
    });
    expect(statistics(history, "2026-12-03").current).toBe(0);
    expect(dayBefore("2026-12-01")).toBe("2026-11-30");
    expect(localDay(new Date(2026, 11, 4, 23, 59))).toBe("2026-12-04");
  });
  it("provides matching translation keys and voice scripts for both languages", () => {
    const keys = (o: object, prefix = ""): string[] =>
      Object.entries(o).flatMap(([key, value]) =>
        typeof value === "object" && !Array.isArray(value)
          ? keys(value, `${prefix}${key}.`)
          : [`${prefix}${key}`],
      );
    expect(keys(en).sort()).toEqual(keys(ru).sort());
    for (const id of exerciseIds.filter((id) => exerciseAvailable(id))) {
      expect(en.e[id].voice.length).toBeGreaterThan(10);
      expect(ru.e[id].voice.length).toBeGreaterThan(10);
    }
  });
});
