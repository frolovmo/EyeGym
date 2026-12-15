import type { AppData, Program } from "./models";

export function homeProgram(
  data: Pick<AppData, "settings" | "programs">,
): Program {
  const custom = data.programs.filter((p) => p.custom);
  return (
    data.programs.find((p) => p.id === data.settings.homeProgramId) ??
    custom[0] ??
    data.programs.find((p) => p.id === "quick")!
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
