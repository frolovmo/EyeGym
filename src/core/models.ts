export const exerciseIds = [
  "blink",
  "horizontal",
  "vertical",
  "diagonal",
  "circle",
  "eight",
  "focus",
  "relax",
  "temple",
  "forehead",
  "jaw",
  "palming",
  "convergence",
  "jumpConvergence",
] as const;
export type ExerciseId = (typeof exerciseIds)[number];
export type Language = "en" | "ru";
export type Theme = "light" | "dark" | "system";
export interface Exercise {
  id: ExerciseId;
  duration: number;
  massage?: boolean;
  moving?: boolean;
  clinical?: boolean;
}
export interface ExercisePreference {
  duration: number;
  enabled: boolean;
}
export interface ProgramStep {
  exerciseId: ExerciseId;
  duration?: number;
  enabled: boolean;
  speed?: number;
}
export interface Program {
  id: string;
  name?: string;
  steps: ProgramStep[];
  custom?: boolean;
}
export interface ResolvedStep {
  exerciseId: ExerciseId;
  duration: number;
  speed: number;
}
export interface Settings {
  language: Language;
  theme: Theme;
  speed: number;
  targetSize: number;
  targetColor: string;
  sound: boolean;
  voice: boolean;
  volume: number;
  countdown: boolean;
  autoNext: boolean;
  reminderMinutes: number;
  homeProgramId: string | null;
  keepAwake: boolean;
  metronome: boolean;
  repeatGuidance: boolean;
}
export interface ProgramReminder {
  id: string;
  programId: string;
  enabled: boolean;
  times: string[];
  lastNotified?: string;
}
export interface SessionRecord {
  id: string;
  programId: string;
  programName?: string;
  completedAt: string;
  localDay: string;
  activeSeconds: number;
  plannedSeconds: number;
  completedExercises: number;
  totalExercises: number;
}
export type SessionStatus =
  "IDLE" | "PREPARING" | "RUNNING" | "PAUSED" | "COMPLETED" | "CANCELLED";
export interface SessionSnapshot {
  id: string;
  programId: string;
  programName?: string;
  steps: ResolvedStep[];
  status: SessionStatus;
  resumeStatus: "PREPARING" | "RUNNING";
  index: number;
  elapsedMs: number;
  activeMs: number;
  completed: number[];
  countdownMs: number;
  awaitingInstruction: boolean;
  revision: number;
  guidanceHeard: string[];
  countdown: boolean;
  autoNext: boolean;
}
export interface AppData {
  version: 1;
  settings: Settings;
  preferences: Record<ExerciseId, ExercisePreference>;
  programs: Program[];
  history: SessionRecord[];
  checkpoint: SessionSnapshot | null;
  reminders: ProgramReminder[];
}
