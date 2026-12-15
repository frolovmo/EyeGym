import {
  availablePrograms,
  programAvailable,
  sessionAvailable,
} from "../config/features";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  Check,
  Eye,
  House,
  Leaf,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";
import type { Program, SessionSnapshot } from "../core/models";
import {
  requiresClinicalGuidance,
  resolveProgram,
  seconds,
} from "../core/exercises";
import { SessionEngine } from "../core/session";
import { homeProgram } from "../core/programs";
import { dueReminders } from "../core/reminders";
import { localDay } from "../core/statistics";
import { addRecord } from "../services/storage";
import { unlockAudio, voicePlayer } from "../services/audio";
import { useStore } from "./store";
import { EyeLogo, Modal } from "../components/ui";
import { Home } from "../features/Home";
import { Library } from "../features/Library";
import { Activity } from "../features/Activity";
import { Settings } from "../features/Settings";
import { ProgramEditor } from "../features/programs/ProgramEditor";
import { Completion, Training } from "../features/training/Training";

const navigation = [
  { id: "home", Icon: House },
  { id: "exercises", Icon: Eye },
  { id: "statistics", Icon: BarChart3 },
  { id: "settings", Icon: Settings2 },
];
export function App() {
  const { t } = useTranslation();
  const { data, update, storageFailed } = useStore();
  const [page, setPage] = useState(location.hash.slice(1) || "home");
  const [editor, setEditor] = useState<Program | null>(null);
  const [engine, setEngine] = useState<SessionEngine | null>(null);
  const [clinicalProgram, setClinicalProgram] = useState<Program | null>(null);
  const [complete, setComplete] = useState<SessionSnapshot | null>(null);
  const [message, setMessage] = useState("");
  const [reminder, setReminder] = useState(false);
  const [scheduled, setScheduled] = useState<string[]>([]);
  const [swError, setSwError] = useState(false);
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisterError: () => setSwError(true) });
  useEffect(() => {
    let alive = true;
    if ("serviceWorker" in navigator)
      void navigator.serviceWorker.ready.then(() => {
        if (alive) setOfflineReady(true);
      });
    return () => {
      alive = false;
    };
  }, [setOfflineReady]);
  useEffect(() => {
    const route = () => {
      setPage(location.hash.slice(1) || "home");
      setComplete(null);
      voicePlayer.stop();
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  useEffect(() => {
    if (!data.settings.reminderMinutes || engine) return;
    let visibleMs = 0,
      previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (!document.hidden) visibleMs += Math.min(now - previous, 1500);
      previous = now;
      if (visibleMs >= data.settings.reminderMinutes * 60000) {
        setReminder(true);
        visibleMs = 0;
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [data.settings.reminderMinutes, engine]);
  useEffect(() => {
    const check = () => {
      if (document.hidden || engine) return;
      const due = dueReminders(data.reminders, new Date()).filter((x) =>
        data.programs.some(
          (p) => p.id === x.reminder.programId && programAvailable(p),
        ),
      );
      if (!due.length) return;
      setScheduled((ids) => [
        ...new Set([...ids, ...due.map((x) => x.reminder.programId)]),
      ]);
      update((d) => ({
        ...d,
        reminders: d.reminders.map((r) => {
          const delivery = due.find((x) => x.reminder.id === r.id);
          return delivery ? { ...r, lastNotified: delivery.key } : r;
        }),
      }));
    };
    check();
    const timer = window.setInterval(check, 15000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [data.reminders, data.programs, engine, update]);
  useEffect(() => {
    if (engine || complete) window.scrollTo(0, 0);
  }, [engine, complete]);
  const start = (program: Program, clinicalConfirmed = false) => {
    if (!programAvailable(program)) {
      setMessage("featureUnavailable");
      return;
    }
    const steps = resolveProgram(program, data);
    if (!steps.length) {
      setMessage("emptyProgram");
      return;
    }
    if (requiresClinicalGuidance(steps) && !clinicalConfirmed) {
      setEditor(null);
      setClinicalProgram(program);
      return;
    }
    if (data.checkpoint && !confirm(t("exitConfirm"))) return;
    unlockAudio();
    voicePlayer.stop();
    setComplete(null);
    setEditor(null);
    setReminder(false);
    setEngine(
      new SessionEngine(
        steps,
        program.id,
        {
          id: crypto.randomUUID(),
          programName: program.custom
            ? program.name
            : program.id.startsWith("single-")
              ? t(`e.${steps[0].exerciseId}.name`)
              : undefined,
          countdown: data.settings.countdown,
          autoNext: data.settings.autoNext,
        },
        () => performance.now(),
      ),
    );
  };
  const finish = useCallback(
    (state: SessionSnapshot) => {
      update((d) => ({
        ...d,
        checkpoint: null,
        history:
          state.status === "COMPLETED"
            ? addRecord(d.history, {
                id: state.id,
                programId: state.programId,
                programName: state.programName,
                completedAt: new Date().toISOString(),
                localDay: localDay(),
                activeSeconds: state.activeMs / 1000,
                plannedSeconds: seconds(state.steps),
                completedExercises: state.completed.length,
                totalExercises: state.steps.length,
              })
            : d.history,
      }));
      setEngine(null);
      if (state.status === "COMPLETED") setComplete(state);
      else if (state.completed.length === 0) setMessage("allSkipped");
    },
    [update],
  );
  const home = () => {
    voicePlayer.stop();
    setEngine(null);
    setComplete(null);
    location.hash = "home";
  };
  const linkedProgram = page.startsWith("program/")
    ? availablePrograms(data.programs).find(
        (p) => encodeURIComponent(p.id) === page.slice(8),
      )
    : undefined;
  if (engine)
    return <Training engine={engine} onFinish={finish} onExit={home} />;
  return (
    <div className="app-shell">
      <header className="app-header">
        <a
          className="brand"
          href="#home"
          onClick={() => setComplete(null)}
          aria-label={t("app")}
        >
          <EyeLogo small />
          <span>
            {t("app")}
            <span className="brand-dot">.</span>
          </span>
        </a>
        <nav className="desktop-nav" aria-label={t("app")}>
          {navigation.map(({ id, Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={() => setComplete(null)}
              className={page === id ? "active" : ""}
              aria-current={page === id ? "page" : undefined}
            >
              <Icon size={17} />
              {t(id)}
            </a>
          ))}
        </nav>
        <span className="header-note">
          <ShieldCheck size={16} />
          {t("yourData")}
        </span>
      </header>
      <main
        className={complete ? "main-content complete-content" : "main-content"}
        id="main-content"
      >
        {storageFailed && (
          <p className="notice warning" role="alert">
            {t("storageError")}
          </p>
        )}
        {message && (
          <div className="notice" role="status">
            {t(message)}
            <button
              className="icon-button"
              aria-label={t("dismiss")}
              onClick={() => setMessage("")}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {reminder && (
          <div className="notice reminder">
            <Leaf size={18} />
            <strong>{t("reminderTitle")}</strong>
            <button
              className="text-button"
              onClick={() => {
                setReminder(false);
                start(homeProgram(data));
              }}
            >
              {t("start")}
            </button>
            <button
              className="icon-button"
              aria-label={t("dismiss")}
              onClick={() => setReminder(false)}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {scheduled.map((id) => {
          const program = availablePrograms(data.programs).find(
            (p) => p.id === id,
          );
          return program ? (
            <div className="notice reminder" key={id} role="status">
              <strong>{t("scheduledReminder", { name: program.name })}</strong>
              <button
                className="button secondary compact"
                onClick={() => {
                  setScheduled((ids) => ids.filter((x) => x !== id));
                  start(program);
                }}
              >
                {t("start")}
              </button>
              <button
                className="icon-button"
                aria-label={t("dismiss")}
                onClick={() =>
                  setScheduled((ids) => ids.filter((x) => x !== id))
                }
              >
                <X size={16} />
              </button>
            </div>
          ) : null;
        })}
        {linkedProgram && !complete && (
          <div className="notice">
            <strong>
              {t("scheduledReminder", {
                name: linkedProgram.name ?? t(`program.${linkedProgram.id}`),
              })}
            </strong>
            <button
              className="button primary compact"
              onClick={() => start(linkedProgram)}
            >
              {t("start")}
            </button>
          </div>
        )}
        {complete ? (
          <Completion state={complete} onHome={home} />
        ) : page === "home" || linkedProgram ? (
          <Home
            onStart={start}
            onRecover={() => {
              if (data.checkpoint) {
                if (!sessionAvailable(data.checkpoint)) {
                  setMessage("featureUnavailable");
                  return;
                }
                if (
                  requiresClinicalGuidance(data.checkpoint.steps) &&
                  !confirm(t("clinicalConfirm"))
                )
                  return;
                unlockAudio();
                setEngine(
                  SessionEngine.restore(data.checkpoint, () =>
                    performance.now(),
                  ),
                );
              }
            }}
          />
        ) : page === "exercises" ? (
          <Library onStart={start} />
        ) : page === "statistics" ? (
          <Activity />
        ) : page === "settings" ? (
          <Settings onEdit={setEditor} />
        ) : (
          <p>{t("notFound")}</p>
        )}
        {!complete && (
          <footer className="app-footer">
            <span
              className={`offline-indicator ${offlineReady ? "is-ready" : ""}`}
            >
              <Check size={13} />
              {t(
                swError
                  ? "offlineError"
                  : offlineReady
                    ? "offlineReady"
                    : "offlinePreparing",
              )}
            </span>
            <span>
              {t("app")} · {t("safetyShort")}
            </span>
          </footer>
        )}
      </main>
      <nav className="bottom-nav" aria-label={t("app")}>
        {navigation.map(({ id, Icon }) => (
          <a
            key={id}
            href={`#${id}`}
            className={page === id ? "active" : ""}
            aria-current={page === id ? "page" : undefined}
            onClick={() => setComplete(null)}
          >
            <Icon size={21} strokeWidth={1.7} />
            <span>{t(id)}</span>
          </a>
        ))}
      </nav>
      {editor && (
        <ProgramEditor
          key={editor.id}
          program={editor}
          onClose={() => setEditor(null)}
          onStart={start}
        />
      )}
      {clinicalProgram && (
        <Modal
          title={t("clinicalTitle")}
          onClose={() => setClinicalProgram(null)}
        >
          <p>{t("clinicalHint")}</p>
          <p className="clinical-warning">{t("clinicalWarning")}</p>
          <p>{t("clinicalConfirm")}</p>
          <a
            className="text-button"
            href="https://www.plymouthhospitals.nhs.uk/display-pil/pil-eye-exercises-6845"
            target="_blank"
            rel="noreferrer"
          >
            {t("clinicalSource")}
          </a>
          <div className="button-row">
            <button
              className="button primary"
              onClick={() => {
                const program = clinicalProgram;
                setClinicalProgram(null);
                start(program, true);
              }}
            >
              {t("clinicalStart")}
            </button>
            <button
              className="button secondary"
              onClick={() => setClinicalProgram(null)}
            >
              {t("cancel")}
            </button>
          </div>
        </Modal>
      )}
      {needRefresh && !complete && (
        <div className="update-toast" role="status">
          <span>{t("updateAvailable")}</span>
          <button
            className="button primary compact"
            onClick={() => {
              void updateServiceWorker(true);
            }}
          >
            {t("update")}
          </button>
        </div>
      )}
    </div>
  );
}
