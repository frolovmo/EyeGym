import { exerciseIds } from "../core/models";
import type {
  AppData,
  ExerciseId,
  Program,
  SessionRecord,
  SessionSnapshot,
} from "../core/models";
import { exercises, presets, validDuration } from "../core/exercises";
import { validTime } from "../core/reminders";

export const STORAGE_KEY = "eyegym.v1";
const object = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const number = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const text = (v: unknown, max = 200): v is string =>
  typeof v === "string" && v.length > 0 && v.length <= max;
const id = (v: unknown): v is ExerciseId =>
  exerciseIds.includes(v as ExerciseId);
export function defaults(language = "en"): AppData {
  return {
    version: 1,
    settings: {
      language: language.startsWith("ru") ? "ru" : "en",
      theme: "system",
      speed: 1,
      targetSize: 28,
      targetColor: "#176c56",
      sound: false,
      voice: true,
      volume: 0.8,
      countdown: true,
      autoNext: true,
      reminderMinutes: 0,
      homeProgramId: null,
      keepAwake: true,
      metronome: true,
      repeatGuidance: false,
    },
    preferences: Object.fromEntries(
      exercises.map((e) => [
        e.id,
        { duration: e.duration, enabled: !e.massage },
      ]),
    ) as AppData["preferences"],
    programs: structuredClone(presets),
    history: [],
    checkpoint: null,
    reminders: [],
  };
}
function validProgram(p: unknown): p is Program {
  if (!object(p) || !text(p.id)) return false;
  const preset = presets.some((x) => x.id === p.id);
  if (preset ? p.custom === true : p.custom !== true || !text(p.name, 80))
    return false;
  return (
    (p.name === undefined || text(p.name, 80)) &&
    (p.custom === undefined || typeof p.custom === "boolean") &&
    Array.isArray(p.steps) &&
    p.steps.length > 0 &&
    p.steps.length <= 50 &&
    p.steps.every(
      (s) =>
        object(s) &&
        id(s.exerciseId) &&
        typeof s.enabled === "boolean" &&
        (s.duration === undefined ||
          (typeof s.duration === "number" && validDuration(s.duration))) &&
        (s.speed === undefined || number(s.speed, 0.25, 2)),
    )
  );
}
function validRecord(r: unknown): r is SessionRecord {
  if (!object(r)) return false;
  return (
    text(r.id) &&
    text(r.programId) &&
    (r.programName === undefined || text(r.programName, 80)) &&
    text(r.completedAt) &&
    Number.isFinite(Date.parse(r.completedAt)) &&
    typeof r.localDay === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(r.localDay) &&
    !Number.isNaN(new Date(r.localDay + "T12:00:00").getTime()) &&
    number(r.activeSeconds, 0, 1e9) &&
    number(r.plannedSeconds, 10, 30000) &&
    number(r.completedExercises, 1, 50) &&
    Number.isInteger(r.completedExercises) &&
    number(r.totalExercises, r.completedExercises, 50) &&
    Number.isInteger(r.totalExercises)
  );
}
function validCheckpoint(v: unknown): v is SessionSnapshot {
  if (
    !object(v) ||
    !text(v.id) ||
    !text(v.programId) ||
    (v.programName !== undefined && !text(v.programName, 80))
  )
    return false;
  if (
    !Array.isArray(v.steps) ||
    !v.steps.length ||
    v.steps.length > 50 ||
    !v.steps.every(
      (s) =>
        object(s) &&
        id(s.exerciseId) &&
        typeof s.duration === "number" &&
        validDuration(s.duration) &&
        number(s.speed, 0.25, 2),
    )
  )
    return false;
  if (
    !number(v.index, 0, v.steps.length - 1) ||
    !Number.isInteger(v.index) ||
    !number(v.revision, 0, 1e9) ||
    !Number.isInteger(v.revision)
  )
    return false;
  const current = v.steps[v.index] as { duration: number };
  return (
    ["PREPARING", "RUNNING", "PAUSED"].includes(v.status as string) &&
    ["PREPARING", "RUNNING"].includes(v.resumeStatus as string) &&
    number(v.elapsedMs, 0, current.duration * 1000) &&
    number(v.activeMs, 0, 1e12) &&
    number(v.countdownMs, 0, 3000) &&
    typeof v.awaitingInstruction === "boolean" &&
    Array.isArray(v.guidanceHeard) &&
    v.guidanceHeard.length <= 128 &&
    v.guidanceHeard.every((key) => text(key, 100)) &&
    new Set(v.guidanceHeard).size === v.guidanceHeard.length &&
    typeof v.countdown === "boolean" &&
    typeof v.autoNext === "boolean" &&
    Array.isArray(v.completed) &&
    new Set(v.completed).size === v.completed.length &&
    v.completed.every(
      (i) =>
        number(i, 0, (v.steps as unknown[]).length - 1) && Number.isInteger(i),
    )
  );
}
export function validateData(raw: unknown): AppData {
  if (!object(raw) || raw.version !== 1) throw new Error("Invalid schema");
  // Additive migration: preserve every existing preference, program and session.
  raw = structuredClone(raw);
  if (!object(raw)) throw new Error("Invalid schema");
  if (object(raw.settings)) {
    for (const [key, value] of Object.entries({
      homeProgramId: null,
      keepAwake: true,
      metronome: true,
      repeatGuidance: false,
    })) {
      if (!(key in raw.settings)) raw.settings[key] = value;
    }
  }
  if (object(raw.preferences) && !("palming" in raw.preferences))
    raw.preferences.palming = { duration: 60, enabled: true };
  if (object(raw.preferences)) {
    for (const key of ["convergence", "jumpConvergence"]) {
      if (!(key in raw.preferences))
        raw.preferences[key] = { duration: 30, enabled: true };
    }
  }
  if (
    Array.isArray(raw.programs) &&
    !raw.programs.some((p) => object(p) && p.id === "strabismus")
  ) {
    raw.programs.push(
      structuredClone(presets.find((p) => p.id === "strabismus")!),
    );
  }
  if (!("reminders" in raw)) raw.reminders = [];
  if (object(raw.checkpoint) && !("guidanceHeard" in raw.checkpoint))
    raw.checkpoint.guidanceHeard = [];
  const s = raw.settings;
  if (
    !object(s) ||
    !["en", "ru"].includes(s.language as string) ||
    !["light", "dark", "system"].includes(s.theme as string) ||
    !number(s.speed, 0.25, 2) ||
    !number(s.targetSize, 12, 60) ||
    typeof s.targetColor !== "string" ||
    !/^#[0-9a-f]{6}$/i.test(s.targetColor) ||
    !number(s.volume, 0, 1) ||
    ![0, 20, 30, 60].includes(s.reminderMinutes as number) ||
    !(s.homeProgramId === null || text(s.homeProgramId)) ||
    ![
      "sound",
      "voice",
      "countdown",
      "autoNext",
      "keepAwake",
      "metronome",
      "repeatGuidance",
    ].every((key) => typeof s[key] === "boolean")
  )
    throw new Error("Invalid settings");
  const pref = raw.preferences;
  if (
    !object(pref) ||
    !exerciseIds.every(
      (key) =>
        object(pref[key]) &&
        typeof pref[key].duration === "number" &&
        validDuration(pref[key].duration) &&
        typeof pref[key].enabled === "boolean",
    )
  )
    throw new Error("Invalid exercise preferences");
  if (
    !Array.isArray(raw.programs) ||
    raw.programs.length > 105 ||
    !raw.programs.every(validProgram) ||
    new Set(raw.programs.map((p) => p.id)).size !== raw.programs.length ||
    !presets.every((p) =>
      (raw.programs as Program[]).some((x) => x.id === p.id),
    )
  )
    throw new Error("Invalid programs");
  if (
    !Array.isArray(raw.history) ||
    raw.history.length > 10000 ||
    !raw.history.every(validRecord) ||
    new Set(raw.history.map((r) => r.id)).size !== raw.history.length
  )
    throw new Error("Invalid history");
  if (raw.checkpoint !== null && !validCheckpoint(raw.checkpoint))
    throw new Error("Invalid session");
  if (
    !Array.isArray(raw.reminders) ||
    raw.reminders.length > 100 ||
    !raw.reminders.every(
      (r) =>
        object(r) &&
        text(r.id) &&
        text(r.programId) &&
        (raw.programs as Program[]).some(
          (p) => p.custom && p.id === r.programId,
        ) &&
        typeof r.enabled === "boolean" &&
        Array.isArray(r.times) &&
        r.times.length >= 1 &&
        r.times.length <= 12 &&
        r.times.every(validTime) &&
        new Set(r.times).size === r.times.length &&
        (r.lastNotified === undefined ||
          (typeof r.lastNotified === "string" &&
            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(r.lastNotified))),
    ) ||
    new Set(raw.reminders.map((r) => r.id)).size !== raw.reminders.length ||
    new Set(raw.reminders.map((r) => r.programId)).size !== raw.reminders.length
  )
    throw new Error("Invalid reminders");
  // Rebuild the top-level shape rather than retaining unrecognized fields.
  return structuredClone({
    version: 1,
    settings: s,
    preferences: pref,
    programs: raw.programs,
    history: raw.history,
    checkpoint: raw.checkpoint,
    reminders: raw.reminders,
  }) as unknown as AppData;
}
export function loadData(
  storage: Pick<Storage, "getItem">,
  language = "en",
): { data: AppData; failed: boolean } {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    return {
      data: raw ? validateData(JSON.parse(raw)) : defaults(language),
      failed: false,
    };
  } catch {
    return { data: defaults(language), failed: true };
  }
}
export function saveData(storage: Pick<Storage, "setItem">, data: AppData) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function addRecord(history: SessionRecord[], record: SessionRecord) {
  return history.some((r) => r.id === record.id)
    ? history
    : [...history, record].slice(-10000);
}
