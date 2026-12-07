import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { Program } from "../../core/models";
import {
  exercises,
  presets,
  resolveProgram,
  seconds,
} from "../../core/exercises";
import { useStore } from "../../app/store";
import {
  Clock,
  DurationInput,
  ExerciseIcon,
  Modal,
  Toggle,
} from "../../components/ui";

export function ProgramEditor({
  program,
  onClose,
  onStart,
}: {
  program: Program;
  onClose: () => void;
  onStart: (program: Program) => void;
}) {
  const { t } = useTranslation();
  const { data, update } = useStore();
  const [draft, setDraft] = useState<Program>(structuredClone(program));
  const resolved = resolveProgram(draft, data);
  const patchStep = (index: number, patch: Partial<Program["steps"][number]>) =>
    setDraft((p) => ({
      ...p,
      steps: p.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  const move = (index: number, offset: number) =>
    setDraft((p) => {
      const steps = [...p.steps];
      [steps[index], steps[index + offset]] = [
        steps[index + offset],
        steps[index],
      ];
      return { ...p, steps };
    });
  const save = () => {
    const normalized = {
      ...draft,
      ...(draft.custom ? { name: draft.name?.trim() || t("newProgram") } : {}),
    };
    update((d) => ({
      ...d,
      programs: d.programs.some((p) => p.id === draft.id)
        ? d.programs.map((p) => (p.id === draft.id ? normalized : p))
        : [...d.programs, normalized],
    }));
    return normalized;
  };
  return (
    <Modal
      title={draft.custom ? t("custom") : t(`program.${draft.id}`)}
      onClose={onClose}
    >
      {draft.custom && (
        <label className="field">
          {t("programName")}
          <input
            maxLength={80}
            value={draft.name ?? ""}
            onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
          />
        </label>
      )}
      <p className="muted">{t("durationHint")}</p>
      <div className="editor-list">
        {draft.steps.map((s, index) => {
          const global = data.preferences[s.exerciseId];
          return (
            <section
              className={`editor-step ${!s.enabled || !global.enabled ? "step-disabled" : ""}`}
              key={`${s.exerciseId}-${index}`}
            >
              <div className="editor-step-top">
                <ExerciseIcon id={s.exerciseId} />
                <strong>{t(`e.${s.exerciseId}.name`)}</strong>
                <div className="order-controls">
                  <button
                    className="icon-button"
                    aria-label={`${t("moveUp")}: ${t(`e.${s.exerciseId}.name`)}`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`${t("moveDown")}: ${t(`e.${s.exerciseId}.name`)}`}
                    disabled={index === draft.steps.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`${t("remove")}: ${t(`e.${s.exerciseId}.name`)}`}
                    disabled={draft.steps.length === 1}
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        steps: p.steps.filter((_, i) => i !== index),
                      }))
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <Toggle
                label={`${t("enabled")}: ${t(`e.${s.exerciseId}.name`)}`}
                checked={s.enabled}
                onChange={(enabled) => patchStep(index, { enabled })}
              />
              {!global.enabled && (
                <p className="field-hint">{t("globalDisabled")}</p>
              )}
              <DurationInput
                label={t("duration")}
                value={s.duration ?? global.duration}
                onChange={(duration) => patchStep(index, { duration })}
              />
              {exercises.find((e) => e.id === s.exerciseId)?.moving && (
                <label className="field range-field">
                  {t("speed")}
                  <input
                    aria-label={`${t("speed")}: ${t(`e.${s.exerciseId}.name`)}`}
                    type="range"
                    min="0.25"
                    max="2"
                    step="0.05"
                    value={s.speed ?? data.settings.speed}
                    onChange={(e) =>
                      patchStep(index, { speed: Number(e.target.value) })
                    }
                  />
                  <output>
                    {(s.speed ?? data.settings.speed).toFixed(2)}×
                  </output>
                </label>
              )}
            </section>
          );
        })}
      </div>
      <label className="field">
        {t("addExercise")}
        <select
          aria-label={t("addExercise")}
          value=""
          disabled={draft.steps.length >= 50}
          onChange={(e) => {
            if (!e.target.value) return;
            setDraft((p) => ({
              ...p,
              steps: [
                ...p.steps,
                {
                  exerciseId: e.target
                    .value as Program["steps"][number]["exerciseId"],
                  enabled: true,
                },
              ],
            }));
          }}
        >
          <option value="">＋ {t("addExercise")}</option>
          {exercises.map((e) => (
            <option key={e.id} value={e.id}>
              {t(`e.${e.id}.name`)}
            </option>
          ))}
        </select>
      </label>
      <div className="editor-summary">
        <span>
          <Clock seconds={seconds(resolved)} /> ·{" "}
          {t("exerciseCount", { count: resolved.length })}
        </span>
        {!resolved.length && <small role="status">{t("emptyProgram")}</small>}
      </div>
      <div className="button-row">
        <button
          className="button primary"
          onClick={() => {
            save();
            onClose();
          }}
        >
          <Plus size={17} />
          {t("save")}
        </button>
        <button
          className="button secondary"
          disabled={!resolved.length}
          onClick={() => onStart(save())}
        >
          {t("start")}
        </button>
      </div>
      <div className="button-row bottom-actions">
        {!draft.custom && (
          <button
            className="text-button"
            onClick={() => {
              if (confirm(t("restoreConfirm")))
                setDraft(
                  structuredClone(presets.find((p) => p.id === draft.id)!),
                );
            }}
          >
            <RotateCcw size={16} />
            {t("restore")}
          </button>
        )}
        {draft.custom && data.programs.some((p) => p.id === draft.id) && (
          <button
            className="text-button danger"
            onClick={() => {
              if (confirm(t("deleteConfirm"))) {
                update((d) => ({
                  ...d,
                  programs: d.programs.filter((p) => p.id !== draft.id),
                  reminders: d.reminders.filter(
                    (r) => r.programId !== draft.id,
                  ),
                  settings: {
                    ...d.settings,
                    homeProgramId:
                      d.settings.homeProgramId === draft.id
                        ? null
                        : d.settings.homeProgramId,
                  },
                }));
                onClose();
              }
            }}
          >
            <Trash2 size={16} />
            {t("delete")}
          </button>
        )}
      </div>
    </Modal>
  );
}
