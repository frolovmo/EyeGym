import type { AppData, Program } from "./models";

export function homeProgram(
  data: Pick<AppData, "settings" | "programs">,
): Program {
  const custom = data.programs.filter((p) => p.custom);
  return (
    custom.find((p) => p.id === data.settings.homeProgramId) ??
    custom[0] ??
    data.programs.find((p) => p.id === "quick")!
  );
}
