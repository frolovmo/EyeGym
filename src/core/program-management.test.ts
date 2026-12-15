import { describe, expect, it } from "vitest";
import { programAvailable } from "../config/features";
import { defaults, validateData } from "../services/storage";
import { homeProgram, nextProgramName, removeCustomProgram } from "./programs";
import { exercises, presets, requiresClinicalGuidance } from "./exercises";

describe("program selection and management", () => {
  it("can select every built-in program even with multiple custom programs", () => {
    const data = defaults();
    data.programs.push({
      id: "own",
      name: "Own",
      custom: true,
      steps: [{ exerciseId: "blink", enabled: true }],
    });
    for (const preset of presets.filter((p) => programAvailable(p))) {
      data.settings.homeProgramId = preset.id;
      expect(homeProgram(data).id).toBe(preset.id);
    }
    data.settings.homeProgramId = "own";
    expect(homeProgram(data).id).toBe("own");
  });
  it("suggests separate names without overwriting an existing program", () => {
    const data = defaults();
    expect(nextProgramName(data.programs, "My program")).toBe("My program");
    data.programs.push({
      id: "one",
      name: "My program",
      custom: true,
      steps: [{ exerciseId: "blink", enabled: true }],
    });
    expect(nextProgramName(data.programs, "My program")).toBe("My program 2");
    data.programs.push({
      id: "two",
      name: "My program 2",
      custom: true,
      steps: [{ exerciseId: "relax", enabled: true }],
    });
    expect(nextProgramName(data.programs, "My program")).toBe("My program 3");
    expect(validateData(data).programs.filter((p) => p.custom)).toHaveLength(2);
  });
  it("deletes only custom programs and cleans their preferences and schedules", () => {
    const data = defaults();
    data.programs.push({
      id: "one",
      name: "One",
      custom: true,
      steps: [{ exerciseId: "blink", enabled: true }],
    });
    data.settings.homeProgramId = "one";
    data.reminders = [
      { id: "r", programId: "one", enabled: true, times: ["09:00"] },
    ];
    const deleted = removeCustomProgram(data, "one");
    expect(deleted.programs.some((p) => p.id === "one")).toBe(false);
    expect(deleted.reminders).toEqual([]);
    expect(deleted.settings.homeProgramId).toBeNull();
    expect(deleted.history).toBe(data.history);
    expect(removeCustomProgram(data, "quick")).toBe(data);
    expect(validateData(deleted)).toEqual(deleted);
  });
});
describe("clinician-guided exercises and migration", () => {
  it("marks both new exercises and detects them in individual or custom sessions", () => {
    for (const id of ["convergence", "jumpConvergence"] as const) {
      expect(exercises.find((e) => e.id === id)).toMatchObject({
        clinical: true,
        moving: false,
      });
      expect(requiresClinicalGuidance([{ exerciseId: id }])).toBe(true);
    }
    expect(requiresClinicalGuidance([{ exerciseId: "focus" }])).toBe(false);
    expect(
      requiresClinicalGuidance(
        presets.find((p) => p.id === "strabismus")!.steps,
      ),
    ).toBe(true);
  });
  it("adds the preset and exercise defaults to older backups without dropping user programs", () => {
    const legacy = JSON.parse(JSON.stringify(defaults()));
    legacy.programs = legacy.programs.filter(
      (p: { id: string }) => p.id !== "strabismus",
    );
    delete legacy.preferences.convergence;
    delete legacy.preferences.jumpConvergence;
    // The old limit was 100 total programs. Adding the new preset must not invalidate those users.
    while (legacy.programs.length < 100)
      legacy.programs.push({
        id: `own-${legacy.programs.length}`,
        name: "Saved program",
        custom: true,
        steps: [{ exerciseId: "blink", enabled: true, duration: 45 }],
      });
    legacy.settings.homeProgramId = "daily";
    const data = validateData(legacy);
    expect(data.programs).toHaveLength(101);
    expect(data.programs.filter((p) => p.custom)).toHaveLength(96);
    expect(data.settings.homeProgramId).toBe("daily");
    expect(data.preferences.convergence.duration).toBe(30);
    expect(data.programs.find((p) => p.id === "strabismus")).toEqual(
      presets.find((p) => p.id === "strabismus"),
    );
    expect(legacy.programs).toHaveLength(100);
  });
});
