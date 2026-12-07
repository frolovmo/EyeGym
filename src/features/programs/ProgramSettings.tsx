import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import type { Program, ProgramReminder } from "../../core/models";
import { useStore } from "../../app/store";
import { Clock, Toggle } from "../../components/ui";
import { resolveProgram, seconds } from "../../core/exercises";
import { validTime } from "../../core/reminders";
import { reminderCalendar } from "../../services/calendar";

export function ProgramSettings({
  onEdit,
}: {
  onEdit: (program: Program) => void;
}) {
  const { t } = useTranslation();
  const { data, update } = useStore();
  const custom = data.programs.filter((p) => p.custom);
  const [selected, setSelected] = useState("");
  const program = custom.find((p) => p.id === selected) ?? custom[0];
  const reminder = data.reminders.find((r) => r.programId === program?.id);
  const [time, setTime] = useState("09:00");
  const [error, setError] = useState("");
  const saveReminder = (patch: Partial<ProgramReminder>) => {
    if (!program) return;
    update((d) => {
      const existing = d.reminders.find((r) => r.programId === program.id);
      const next: ProgramReminder = {
        id: existing?.id ?? crypto.randomUUID(),
        programId: program.id,
        enabled: true,
        times: [],
        ...existing,
        ...patch,
      };
      return {
        ...d,
        reminders: next.times.length
          ? [...d.reminders.filter((r) => r.programId !== program.id), next]
          : d.reminders.filter((r) => r.programId !== program.id),
      };
    });
  };
  return (
    <section className="settings-panel panel program-settings">
      <h2>{t("managePrograms")}</h2>
      <p className="muted">{t("manageProgramsHint")}</p>
      <label className="setting-field">
        {t("homeProgram")}
        <select
          aria-label={t("homeProgram")}
          value={
            custom.some((p) => p.id === data.settings.homeProgramId)
              ? data.settings.homeProgramId!
              : ""
          }
          onChange={(e) =>
            update((d) => ({
              ...d,
              settings: {
                ...d.settings,
                homeProgramId: e.target.value || null,
              },
            }))
          }
        >
          <option value="">{t("homeProgramAuto")}</option>
          {custom.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <p className="field-hint">{t("homeProgramHint")}</p>
      <div className="settings-program-list">
        {data.programs.map((p) => (
          <div className="settings-program-row" key={p.id}>
            <div>
              <strong>{p.custom ? p.name : t(`program.${p.id}`)}</strong>
              <small>
                <Clock seconds={seconds(resolveProgram(p, data))} /> ·{" "}
                {t("exerciseCount", { count: resolveProgram(p, data).length })}
              </small>
            </div>
            <button
              className="icon-button"
              aria-label={`${t("configure")}: ${p.custom ? p.name : t(`program.${p.id}`)}`}
              onClick={() => onEdit(p)}
            >
              <SlidersHorizontal size={19} />
            </button>
          </div>
        ))}
      </div>
      <button
        className="button secondary"
        disabled={data.programs.length >= 100}
        onClick={() =>
          onEdit({
            id: crypto.randomUUID(),
            name: t("newProgram"),
            custom: true,
            steps: [{ exerciseId: "blink", enabled: true }],
          })
        }
      >
        <Plus size={17} />
        {t("createProgram")}
      </button>
      <div className="schedule-settings">
        <h2>{t("programReminders")}</h2>
        <p className="muted">{t("programReminderHint")}</p>
        {!program ? (
          <p className="field-hint">{t("noCustomReminders")}</p>
        ) : (
          <>
            <label className="setting-field">
              {t("reminderProgram")}
              <select
                aria-label={t("reminderProgram")}
                value={program.id}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setError("");
                }}
              >
                {custom.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            {!!reminder && (
              <Toggle
                label={t("reminderEnabled")}
                checked={reminder.enabled}
                onChange={(enabled) => saveReminder({ enabled })}
              />
            )}
            <div className="schedule-times">
              {reminder?.times.map((item) => (
                <span className="schedule-time" key={item}>
                  <time>{item}</time>
                  <button
                    className="icon-button"
                    aria-label={`${t("removeTime")}: ${item}`}
                    onClick={() =>
                      saveReminder({
                        times: reminder.times.filter((x) => x !== item),
                      })
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </span>
              ))}
            </div>
            <div className="schedule-add">
              <label className="field">
                {t("reminderTime")}
                <input
                  type="time"
                  value={time}
                  onChange={(e) => {
                    setTime(e.target.value);
                    setError("");
                  }}
                />
              </label>
              <button
                className="button secondary"
                disabled={
                  !validTime(time) || (reminder?.times.length ?? 0) >= 12
                }
                onClick={() => {
                  if (reminder?.times.includes(time)) {
                    setError("reminderDuplicate");
                    return;
                  }
                  saveReminder({
                    times: [...(reminder?.times ?? []), time].sort(),
                  });
                  setError("");
                }}
              >
                <Plus size={16} />
                {t("addTime")}
              </button>
            </div>
            {error && (
              <p role="alert" className="field-hint">
                {t(error)}
              </p>
            )}
            {reminder?.enabled && (
              <>
                <button
                  className="button secondary"
                  onClick={() => {
                    const url = new URL(
                      import.meta.env.BASE_URL,
                      location.origin,
                    );
                    url.hash = `program/${encodeURIComponent(program.id)}`;
                    const file = URL.createObjectURL(
                      new Blob(
                        [reminderCalendar(reminder, program.name!, url.href)],
                        { type: "text/calendar;charset=utf-8" },
                      ),
                    );
                    const anchor = document.createElement("a");
                    anchor.href = file;
                    anchor.download = "eyegym-reminders.ics";
                    anchor.click();
                    window.setTimeout(() => URL.revokeObjectURL(file), 1000);
                  }}
                >
                  {t("exportCalendar")}
                </button>
                <p className="field-hint">{t("calendarReminderHint")}</p>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
