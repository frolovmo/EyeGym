import type { AppData, Program } from "./models";
import { availablePrograms } from "../config/features";

export function homeProgram(
  data: Pick<AppData, "settings" | "programs">,
): Program {
  const programs = availablePrograms(data.programs);
  const custom = programs.filter((p) => p.custom);
  return (
    programs.find((p) => p.id === data.settings.homeProgramId) ??
    custom[0] ??
    programs.find((p) => p.id === "quick") ??
    programs[0]!
  );
}

export function removeCustomProgram(data: AppData, id: string): AppData {
  if (!data.programs.some((p) => p.id === id && p.custom)) return data;
  return {
    ...data,
    programs: data.programs.filter((p) => p.id !== id),
    reminders: data.reminders.filter((r) => r.programId !== id),
    settings: {
      ...data.settings,
      homeProgramId:
        data.settings.homeProgramId === id ? null : data.settings.homeProgramId,
    },
  };
}
export function nextProgramName(programs: Program[], base: string): string {
  const names = new Set(programs.map((p) => p.name));
  if (!names.has(base)) return base;
  let number = 2;
  while (names.has(`${base} ${number}`)) number++;
  return `${base} ${number}`;
}
