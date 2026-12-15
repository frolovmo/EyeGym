import { describe, expect, it } from "vitest";
import { exerciseIds } from "../core/models";
import type { ExerciseId, Program } from "../core/models";
import {
  presetIds,
  parseFeatureConfig,
  exerciseAvailable,
  programAvailable,
  sessionAvailable,
  audioAvailable,
  filterTranslations,
  featureConfig,
} from "./features";
import type { FeatureConfig } from "./features";
import { defaults, validateData } from "../services/storage";
import { resolveProgram } from "../core/exercises";
import { SessionEngine } from "../core/session";

const full = (): FeatureConfig => ({
  distribution: "web",
  exercises: Object.fromEntries(exerciseIds.map((id) => [id, true])) as Record<
    ExerciseId,
    boolean
  >,
  programs: Object.fromEntries(
    presetIds.map((id) => [id, true]),
  ) as FeatureConfig["programs"],
});
const store = () => {
  const config = full();
  config.distribution = "google";
  for (const id of [
    "convergence",
    "jumpConvergence",
    "temple",
    "forehead",
    "jaw",
    "palming",
  ] as const)
    config.exercises[id] = false;
  config.programs.strabismus = false;
  return config;
};
describe("feature properties", () => {
  it("validates complete flags and rejects typos or non-booleans", () => {
    expect(parseFeatureConfig(full()).distribution).toBe("web");
    expect(() =>
      parseFeatureConfig({
        ...full(),
        exercises: { ...full().exercises, unknown: true },
      }),
    ).toThrow();
    expect(() =>
      parseFeatureConfig({ ...full(), distribution: "invalid" }),
    ).toThrow();
    expect(() =>
      parseFeatureConfig({ ...full(), programs: { quick: "false" } }),
    ).toThrow();
  });
  it("gates every exercise and whole programs, including disabled entries", () => {
    const config = store();
    expect(
      exerciseIds.filter((id) => exerciseAvailable(id, config)),
    ).toHaveLength(8);
    const program: Program = {
      id: "custom",
      custom: true,
      name: "Saved plan",
      steps: [
        { exerciseId: "blink", enabled: true },
        { exerciseId: "convergence", enabled: false },
      ],
    };
    expect(programAvailable(program, config)).toBe(false);
    expect(
      programAvailable(
        { ...program, steps: [{ exerciseId: "blink", enabled: true }] },
        config,
      ),
    ).toBe(true);
    expect(
      programAvailable(
        { id: "strabismus", steps: [{ exerciseId: "relax", enabled: true }] },
        config,
      ),
    ).toBe(false);
    expect(
      sessionAvailable(
        {
          programId: "strabismus",
          steps: [{ exerciseId: "relax", duration: 30, speed: 1 }],
        },
        config,
      ),
    ).toBe(false);
  });
  it("removes unavailable narration and translation resources", () => {
    const resource = {
      e: Object.fromEntries(
        exerciseIds.map((id) => [
          id,
          { name: id, instructions: `Instructions for ${id}` },
        ]),
      ),
      program: { quick: "Quick", strabismus: "Clinical" },
      programDescription: { strabismus: "Clinical description" },
      clinicalWarning: "Clinical warning",
      palmingLabel: "Palming",
      massage: "Massage",
      cues: {
        gentle: "Touch gently",
        breathe: "Breathe",
        complete: "Complete",
      },
    };
    const filtered = filterTranslations(resource, store());
    expect(Object.keys(filtered.e as object)).toHaveLength(8);
    expect(filtered.clinicalWarning).toBeUndefined();
    expect(filtered.palmingLabel).toBeUndefined();
    expect(filtered.cues).toEqual({ breathe: "Breathe", complete: "Complete" });
    expect(audioAvailable("convergence", store())).toBe(false);
    expect(audioAvailable("cue-gentle", store())).toBe(false);
    expect(audioAvailable("cue-breathe", store())).toBe(true);
    expect(filterTranslations(resource, full())).toEqual(resource);
  });
  it("retains unavailable imported programs, preferences and checkpoints without making them runnable", () => {
    const disabled = exerciseIds.find((id) => !exerciseAvailable(id));
    const data = defaults();
    if (!disabled) {
      expect(Object.values(featureConfig.exercises).every(Boolean)).toBe(true);
      return;
    }
    const program: Program = {
      id: "archived",
      custom: true,
      name: "My saved program",
      steps: [
        { exerciseId: "blink", enabled: true },
        { exerciseId: disabled, enabled: true },
      ],
    };
    data.programs.push(program);
    data.settings.homeProgramId = "archived";
    const engine = new SessionEngine(
      [{ exerciseId: "blink", duration: 30, speed: 1 }],
      "archived",
      { id: "session", countdown: false, autoNext: true },
      () => 0,
    );
    engine.start();
    const checkpoint = engine.snapshot;
    checkpoint.steps[0].exerciseId = disabled;
    data.checkpoint = checkpoint;
    const imported = validateData(JSON.parse(JSON.stringify(data)));
    expect(imported.programs.find((p) => p.id === "archived")).toEqual(program);
    expect(imported.checkpoint).toEqual(checkpoint);
    expect(imported.preferences[disabled]).toEqual(data.preferences[disabled]);
    expect(resolveProgram(program, imported)).toEqual([]);
    expect(sessionAvailable(checkpoint)).toBe(false);
    expect(() => SessionEngine.restore(checkpoint, () => 0)).toThrow(
      "unavailable",
    );
  });
});
