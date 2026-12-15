import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Download,
  Globe,
  Info,
  ShieldCheck,
  Smartphone,
  Upload,
  Volume2,
} from "lucide-react";
import type { Program, Settings as SettingsType } from "../core/models";
import { useStore } from "../app/store";
import { defaults, validateData } from "../services/storage";
import { unlockAudio, voicePlayer } from "../services/audio";
import {
  DurationInput,
  ExerciseIcon,
  ClinicalBadge,
  PageTitle,
  Toggle,
} from "../components/ui";
import { ProgramSettings } from "./programs/ProgramSettings";
import { availableExercises as exercises } from "../core/exercises";

export function Settings({ onEdit }: { onEdit: (program: Program) => void }) {
  const { t } = useTranslation();
  const { data, update, replace, reset } = useStore();
  const [message, setMessage] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const s = data.settings;
  const patch = <K extends keyof SettingsType>(
    key: K,
    value: SettingsType[K],
  ) => {
    voicePlayer.stop();
    update((d) => ({ ...d, settings: { ...d.settings, [key]: value } }));
  };
  const exportData = () => {
    const blob = new Blob(
      [JSON.stringify({ ...data, checkpoint: null }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `eyegym-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importData = async (selected?: File) => {
    if (!selected) return;
    if (selected.size > 10 * 1024 * 1024) {
      setMessage("fileTooLarge");
      return;
    }
    try {
      const next = validateData(JSON.parse(await selected.text()));
      if (confirm(t("importConfirm"))) {
        replace({ ...next, checkpoint: null });
        setMessage("importSuccess");
      }
    } catch {
      setMessage("importError");
    }
    if (file.current) file.current.value = "";
  };
  return (
    <>
      <PageTitle title={t("settingsTitle")} subtitle={t("settingsIntro")} />
      <ProgramSettings onEdit={onEdit} />
      <div className="settings-grid">
        <div>
          <section className="settings-panel panel">
            <h2>
              <Globe size={19} />
              {t("appearance")}
            </h2>
            <label className="setting-field">
              {t("language")}
              <select
                aria-label={t("language")}
                value={s.language}
                onChange={(e) =>
                  patch("language", e.target.value as SettingsType["language"])
                }
              >
                <option value="en">{t("english")}</option>
                <option value="ru">{t("russian")}</option>
              </select>
            </label>
            <fieldset className="theme-field">
              <legend>{t("theme")}</legend>
              <div className="segmented">
                {(["light", "dark", "system"] as const).map((theme) => (
                  <button
                    key={theme}
                    aria-pressed={s.theme === theme}
                    className={s.theme === theme ? "selected" : ""}
                    onClick={() => patch("theme", theme)}
                  >
                    {t(theme)}
                  </button>
                ))}
              </div>
            </fieldset>
          </section>
          <section className="settings-panel panel">
            <h2>{t("trainingSettings")}</h2>
            <Toggle
              label={t("keepAwake")}
              description={t("keepAwakeHint")}
              checked={s.keepAwake}
              onChange={(v) => patch("keepAwake", v)}
            />
            <label className="setting-field range-setting">
              {t("speed")}
              <input
                type="range"
                min="0.25"
                max="2"
                step="0.05"
                value={s.speed}
                onChange={(e) => patch("speed", Number(e.target.value))}
              />
              <output>{s.speed.toFixed(2)}×</output>
            </label>
            <label className="setting-field range-setting">
              {t("targetSize")}
              <input
                type="range"
                min="12"
                max="60"
                step="2"
                value={s.targetSize}
                onChange={(e) => patch("targetSize", Number(e.target.value))}
              />
              <output>{s.targetSize}px</output>
            </label>
            <fieldset className="color-field">
              <legend>{t("targetColor")}</legend>
              <div className="color-options">
                {[
                  ["#176c56", "green"],
                  ["#2468a0", "blue"],
                  ["#85538d", "purple"],
                ].map(([color, label]) => (
                  <button
                    key={color}
                    style={{ background: color }}
                    aria-label={t(label)}
                    aria-pressed={s.targetColor === color}
                    className={s.targetColor === color ? "selected" : ""}
                    onClick={() => patch("targetColor", color)}
                  >
                    {s.targetColor === color ? "✓" : ""}
                  </button>
                ))}
              </div>
            </fieldset>
            <Toggle
              label={t("countdown")}
              checked={s.countdown}
              onChange={(v) => patch("countdown", v)}
            />
            <Toggle
              label={t("autoNext")}
              checked={s.autoNext}
              onChange={(v) => patch("autoNext", v)}
            />
          </section>
          <section className="settings-panel panel">
            <h2>
              <Volume2 size={19} />
              {t("voice")}
            </h2>
            <Toggle
              label={t("voice")}
              description={t("voiceHint")}
              checked={s.voice}
              onChange={(v) => patch("voice", v)}
            />
            <Toggle
              label={t("repeatGuidance")}
              description={t("repeatGuidanceHint")}
              checked={s.repeatGuidance}
              onChange={(v) => patch("repeatGuidance", v)}
            />
            <Toggle
              label={t("metronome")}
              description={t("metronomeHint")}
              checked={s.metronome}
              onChange={(v) => patch("metronome", v)}
            />
            <label className="setting-field range-setting">
              {t("volume")}
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={s.volume}
                onChange={(e) => patch("volume", Number(e.target.value))}
              />
              <output>{Math.round(s.volume * 100)}%</output>
            </label>
            <button
              className="text-button"
              onClick={() => {
                unlockAudio();
                void voicePlayer
                  .play(exercises[0].id, s.language, s.volume)
                  .then((ok) => {
                    if (!ok) setMessage("audioFailed");
                  });
              }}
            >
              <Volume2 size={17} />
              {t("preview")}
            </button>
            <Toggle
              label={t("sound")}
              checked={s.sound}
              onChange={(v) => patch("sound", v)}
            />
          </section>
          <section className="settings-panel panel">
            <h2>{t("preferences")}</h2>
            <p className="muted">{t("durationHint")}</p>
            {exercises.map((e) => (
              <details className="preference-detail" key={e.id}>
                <summary>
                  <ExerciseIcon id={e.id} />
                  <span>
                    {t(`e.${e.id}.name`)}
                    {e.clinical && <ClinicalBadge />}
                  </span>
                  <small>
                    {t(data.preferences[e.id].enabled ? "enabled" : "disabled")}
                  </small>
                </summary>
                <Toggle
                  label={`${t("enabled")}: ${t(`e.${e.id}.name`)}`}
                  checked={data.preferences[e.id].enabled}
                  onChange={(enabled) =>
                    update((d) => ({
                      ...d,
                      preferences: {
                        ...d.preferences,
                        [e.id]: { ...d.preferences[e.id], enabled },
                      },
                    }))
                  }
                />
                <DurationInput
                  label={t("duration")}
                  value={data.preferences[e.id].duration}
                  onChange={(duration) =>
                    update((d) => ({
                      ...d,
                      preferences: {
                        ...d.preferences,
                        [e.id]: { ...d.preferences[e.id], duration },
                      },
                    }))
                  }
                />
              </details>
            ))}
            <button
              className="text-button"
              onClick={() => {
                if (confirm(t("restoreConfirm")))
                  update((d) => ({
                    ...d,
                    preferences: defaults(s.language).preferences,
                  }));
              }}
            >
              {t("resetPreferences")}
            </button>
          </section>
        </div>
        <div>
          <section className="settings-panel panel">
            <h2>{t("reminders")}</h2>
            <p className="muted">{t("reminderHint")}</p>
            <label className="setting-field">
              {t("reminders")}
              <select
                value={s.reminderMinutes}
                onChange={(e) =>
                  patch("reminderMinutes", Number(e.target.value))
                }
              >
                {[0, 20, 30, 60].map((n) => (
                  <option key={n} value={n}>
                    {n ? t("everyMinutes", { count: n }) : t("off")}
                  </option>
                ))}
              </select>
            </label>
          </section>
          <section className="settings-panel panel">
            <h2>
              <ShieldCheck size={19} />
              {t("yourData")}
            </h2>
            <p className="muted">{t("dataHint")}</p>
            <div className="button-stack">
              <button className="button secondary" onClick={exportData}>
                <Download size={17} />
                {t("export")}
              </button>
              <button
                className="button secondary"
                onClick={() => file.current?.click()}
              >
                <Upload size={17} />
                {t("import")}
              </button>
              <input
                ref={file}
                type="file"
                accept="application/json,.json"
                hidden
                aria-label={t("import")}
                onChange={(e) => {
                  void importData(e.target.files?.[0]);
                }}
              />
              <button
                className="text-button danger"
                onClick={() => {
                  if (confirm(t("resetConfirm"))) {
                    reset();
                    setMessage("");
                  }
                }}
              >
                {t("reset")}
              </button>
            </div>
            {message && (
              <p className="notice" role="status">
                {t(message)}
              </p>
            )}
          </section>
          <section className="settings-panel panel install-panel">
            <h2>
              <Smartphone size={19} />
              {t("install")}
            </h2>
            <p>{t("installIos")}</p>
            <p>{t("installAndroid")}</p>
          </section>
          <section className="settings-panel panel about-panel">
            <h2>
              <Info size={19} />
              {t("about")}
            </h2>
            <p>{t("aboutBody")}</p>
            <p>{t("privacy")}</p>
            <details>
              <summary>{t("about")}</summary>
              <p>{t("disclaimer")}</p>
            </details>
            <p className="version">{t("version", { version: "1.2.0" })}</p>
          </section>
        </div>
      </div>
    </>
  );
}
