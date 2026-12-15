import properties from "../../config/features.json" with { type: "json" };
import { exerciseIds } from "../core/models.ts";
import type {
  ExerciseId,
  Program,
  ResolvedStep,
  SessionSnapshot,
} from "../core/models";

export const presetIds = [
  "quick",
  "daily",
  "relief",
  "extended",
  "strabismus",
] as const;
export interface FeatureConfig {
  distribution: "web" | "google" | "apple";
  exercises: Record<ExerciseId, boolean>;
  programs: Record<(typeof presetIds)[number], boolean>;
}
export function parseFeatureConfig(raw: unknown): FeatureConfig {
  if (!raw || typeof raw !== "object")
    throw new Error("Invalid feature configuration");
  const config = raw as FeatureConfig;
  if (!["web", "google", "apple"].includes(config.distribution))
    throw new Error("Invalid distribution");
  for (const [key, ids] of [
    ["exercises", exerciseIds],
    ["programs", presetIds],
  ] as const) {
    const values = config[key];
    if (
      !values ||
      typeof values !== "object" ||
      Object.keys(values).length !== ids.length ||
      !ids.every(
        (id) => typeof (values as Record<string, unknown>)[id] === "boolean",
      )
    )
      throw new Error(
        `Feature configuration must define every known ${key} flag as true/false`,
      );
  }
  if (
    !Object.values(config.exercises).some(Boolean) ||
    !Object.values(config.programs).some(Boolean)
  )
    throw new Error("At least one exercise and preset must remain enabled");
  return config;
}
export const featureConfig = parseFeatureConfig(properties);
export function exerciseAvailable(id: ExerciseId, config = featureConfig) {
  return config.exercises[id] === true;
}
export function stepsAvailable(
  steps: Pick<ResolvedStep, "exerciseId">[],
  config = featureConfig,
) {
  return (
    steps.length > 0 &&
    steps.every((s) => exerciseAvailable(s.exerciseId, config))
  );
}
export function programAvailable(program: Program, config = featureConfig) {
  return (
    (!(program.id in config.programs) ||
      config.programs[program.id as keyof FeatureConfig["programs"]] ===
        true) &&
    stepsAvailable(program.steps, config)
  );
}
export function availablePrograms(programs: Program[], config = featureConfig) {
  return programs.filter((p) => programAvailable(p, config));
}
export function sessionAvailable(
  session: Pick<SessionSnapshot, "programId" | "steps">,
  config = featureConfig,
) {
  return programAvailable(
    {
      id: session.programId,
      steps: session.steps.map((s) => ({ ...s, enabled: true })),
    },
    config,
  );
}
const cueExercises: Record<string, ExerciseId[]> = {
  near: ["focus"],
  far: ["focus"],
  close: ["blink"],
  open: ["blink"],
  breathe: ["relax", "palming"],
  gentle: ["temple", "forehead", "jaw"],
  right: ["horizontal"],
  left: ["horizontal"],
  up: ["vertical"],
  down: ["vertical"],
  diagonalOne: ["diagonal"],
  diagonalTwo: ["diagonal"],
  circle: ["circle"],
  eight: ["eight"],
};
export function audioAvailable(key: string, config = featureConfig) {
  if (key === "cue-complete" || key === "silence") return true;
  if (exerciseIds.includes(key as ExerciseId))
    return exerciseAvailable(key as ExerciseId, config);
  return (
    key.startsWith("cue-") &&
    !!cueExercises[key.slice(4)]?.some((id) => exerciseAvailable(id, config))
  );
}

// Used before JSON resources are bundled. Disabled exercise instructions are not shipped.
export function filterTranslations(
  resource: Record<string, unknown>,
  config = featureConfig,
) {
  const result = structuredClone(resource);
  const entries = result.e as Record<string, unknown> | undefined;
  for (const id of exerciseIds)
    if (!exerciseAvailable(id, config) && entries) delete entries[id];
  for (const key of ["program", "programDescription"]) {
    const entries = result[key] as Record<string, unknown> | undefined;
    for (const id of presetIds)
      if (!config.programs[id] && entries) delete entries[id];
  }
  if (!config.exercises.convergence && !config.exercises.jumpConvergence) {
    for (const key of Object.keys(result))
      if (
        key.startsWith("clinical") ||
        ["realTargets", "timerPlaceholder"].includes(key)
      )
        delete result[key];
  }
  const cues = result.cues as Record<string, unknown> | undefined;
  if (cues)
    for (const key of Object.keys(cues))
      if (!audioAvailable(`cue-${key}`, config)) delete cues[key];
  if (!config.exercises.palming) delete result.palmingLabel;
  if (
    !["temple", "forehead", "jaw"].some((id) =>
      exerciseAvailable(id as ExerciseId, config),
    )
  ) {
    delete result.massage;
    delete result.massageHint;
  }
  return result;
}
