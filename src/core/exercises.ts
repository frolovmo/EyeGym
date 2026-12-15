import { exerciseIds } from "./models";
import { exerciseAvailable, programAvailable } from "../config/features";
import type {
  AppData,
  Exercise,
  ExerciseId,
  Program,
  ResolvedStep,
} from "./models";

export const MIN_DURATION = 10;
export const MAX_DURATION = 600;
export const exercises: Exercise[] = exerciseIds.map((id, index) => ({
  id,
  duration: id === "focus" || id === "relax" || id === "palming" ? 60 : 30,
  moving: index >= 1 && index <= 5,
  massage: ["temple", "forehead", "jaw"].includes(id),
  clinical: ["convergence", "jumpConvergence"].includes(id),
}));
const step = (exerciseId: ExerciseId, duration: number, speed?: number) => ({
  exerciseId,
  duration,
  enabled: true,
  ...(speed ? { speed } : {}),
});
export const presets: Program[] = [
  {
    id: "quick",
    steps: [step("blink", 30), step("focus", 60), step("relax", 30)],
  },
  {
    id: "daily",
    steps: exercises.slice(0, 8).map((e) => step(e.id, e.duration)),
  },
  {
    id: "relief",
    steps: [
      step("blink", 60),
      step("focus", 60),
      step("horizontal", 30),
      step("vertical", 30),
      step("relax", 120),
    ],
  },
  {
    id: "extended",
    steps: exercises
      .slice(0, 8)
      .map((e) =>
        step(e.id, e.id === "focus" || e.id === "relax" ? 120 : 60, 0.65),
      ),
  },
  {
    id: "strabismus",
    steps: [
      step("convergence", 30),
      step("relax", 30),
      step("jumpConvergence", 30),
      step("relax", 30),
    ],
  },
];
export const availableExercises = exercises.filter((e) =>
  exerciseAvailable(e.id),
);
export const availablePresets = presets.filter((p) => programAvailable(p));
if (!availablePresets.length)
  throw new Error("Feature configuration leaves no playable built-in program");
export const requiresClinicalGuidance = (
  steps: Pick<ResolvedStep, "exerciseId">[],
) => steps.some((s) => exercises.find((e) => e.id === s.exerciseId)?.clinical);
export const validDuration = (value: number) =>
  Number.isInteger(value) && value >= MIN_DURATION && value <= MAX_DURATION;
export function resolveProgram(
  program: Program,
  data: Pick<AppData, "preferences" | "settings">,
): ResolvedStep[] {
  if (!programAvailable(program)) return [];
  return program.steps
    .filter((s) => s.enabled && data.preferences[s.exerciseId].enabled)
    .map((s) => ({
      exerciseId: s.exerciseId,
      duration: s.duration ?? data.preferences[s.exerciseId].duration,
      speed: s.speed ?? data.settings.speed,
    }));
}
export const seconds = (steps: ResolvedStep[]) =>
  steps.reduce((total, s) => total + s.duration, 0);
export function trajectory(
  id: ExerciseId,
  elapsedSeconds: number,
  speed: number,
  width: number,
  height: number,
  size: number,
  reverse = false,
) {
  const x = Math.max(0, width / 2 - size / 2 - 24);
  const y = Math.max(0, height / 2 - size / 2 - 24);
  const a = ((elapsedSeconds * Math.PI) / 4) * speed * (reverse ? -1 : 1);
  switch (id) {
    case "horizontal":
      return { x: Math.sin(a) * x, y: 0 };
    case "vertical":
      return { x: 0, y: Math.sin(a) * y };
    case "diagonal":
      return { x: Math.sin(a) * x, y: Math.sin(a / 2) * y };
    case "circle":
      return { x: Math.sin(a) * x, y: Math.cos(a) * y };
    case "eight":
      return { x: Math.sin(a) * x, y: Math.sin(2 * a) * y * 0.8 };
    default:
      return { x: 0, y: 0 };
  }
}
export function phase(
  id: ExerciseId,
  elapsed: number,
  speed = 1,
): string | null {
  if (id === "focus")
    return Math.floor(elapsed / 10) % 2 === 0 ? "near" : "far";
  if (id === "blink")
    return Math.floor(elapsed / 4) % 2 === 0 ? "close" : "open";
  if (id === "relax" || id === "palming") return "breathe";
  if (id === "temple" || id === "forehead" || id === "jaw") return "gentle";
  if (id === "horizontal")
    return Math.cos(((elapsed * Math.PI) / 4) * speed) >= 0 ? "right" : "left";
  if (id === "vertical")
    return Math.cos(((elapsed * Math.PI) / 4) * speed) >= 0 ? "down" : "up";
  if (id === "diagonal")
    return Math.floor(elapsed / 8) % 2 === 0 ? "diagonalOne" : "diagonalTwo";
  if (id === "circle") return "circle";
  if (id === "eight") return "eight";
  return null;
}
