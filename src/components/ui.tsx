import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUpRight,
  Circle,
  Eye,
  EyeClosed,
  Hand,
  Infinity as InfinityIcon,
  Leaf,
  MoveVertical,
  ScanEye,
  Sparkles,
} from "lucide-react";
import type { ExerciseId } from "../core/models";
import { MAX_DURATION, MIN_DURATION, validDuration } from "../core/exercises";

export function ClosedEyes({ palming = false }: { palming?: boolean }) {
  const { t } = useTranslation();
  return (
    <span
      className={`closed-eyes ${palming ? "is-palming" : ""}`}
      role="img"
      aria-label={t(palming ? "palmingLabel" : "closedEyes")}
    >
      <svg viewBox="0 0 140 95" fill="none" aria-hidden="true">
        <path
          d="M22 40q18 22 36 0m24 0q18 22 36 0M29 48l-5 9m21-3v10m44-16-5 9m21-3v10"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {palming && (
          <path
            d="M10 73C-2 30 8 9 34 14L61 23M130 73c12-43 2-64-24-59L79 23"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
      </svg>
    </span>
  );
}
export function EyeLogo({ small = false }: { small?: boolean }) {
  return (
    <span className={`eye-logo ${small ? "small" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 64 40" fill="none">
        <path
          d="M4 20C17-2 47-2 60 20 47 42 17 42 4 20Z"
          stroke="currentColor"
          strokeWidth="3"
        />
        <circle cx="32" cy="20" r="8" fill="currentColor" />
        <circle cx="35" cy="17" r="2" fill="var(--brand)" />
      </svg>
    </span>
  );
}
const icons = {
  blink: Eye,
  horizontal: ArrowLeftRight,
  vertical: MoveVertical,
  diagonal: ArrowUpRight,
  circle: Circle,
  eight: InfinityIcon,
  focus: ScanEye,
  relax: Leaf,
  temple: Hand,
  forehead: Sparkles,
  jaw: Hand,
  palming: EyeClosed,
  convergence: ScanEye,
  jumpConvergence: ScanEye,
};
export function ClinicalBadge() {
  const { t } = useTranslation();
  return <span className="clinical-badge">{t("clinicalBadge")}</span>;
}
export function ExerciseIcon({ id }: { id: ExerciseId }) {
  const Icon = icons[id];
  return (
    <span className={`exercise-icon ${id}`}>
      <Icon size={24} strokeWidth={1.6} aria-hidden="true" />
    </span>
  );
}
export function PageTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-title">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}) {
  const id = useId();
  return (
    <label className="toggle-row" htmlFor={id}>
      <span>
        <span className="label-title">{label}</span>
        {description && (
          <span className="field-hint" id={`${id}-description`}>
            {description}
          </span>
        )}
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-label={label}
        aria-describedby={description ? `${id}-description` : undefined}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="switch" aria-hidden="true" />
    </label>
  );
}
export function DurationInput({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(String(value));
  const [invalid, setInvalid] = useState(false);
  const id = useId();
  useEffect(() => {
    setDraft(String(value));
    setInvalid(false);
  }, [value]);
  return (
    <div className="duration-field">
      <label htmlFor={id}>{label}</label>
      <div className="number-wrap">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={MIN_DURATION}
          max={MAX_DURATION}
          step="1"
          value={draft}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            const valid = validDuration(Number(text));
            setInvalid(!valid);
            if (valid) onChange(Number(text));
          }}
          onBlur={() => {
            if (!validDuration(Number(draft))) {
              setDraft(String(value));
              setInvalid(false);
            }
          }}
        />
        <span>{t("seconds")}</span>
      </div>
      {invalid && (
        <small id={`${id}-error`} role="alert">
          {t("durationInvalid")}
        </small>
      )}
      <div className="duration-presets">
        {[30, 60, 120].map((n) => (
          <button
            key={n}
            type="button"
            className={value === n ? "selected" : ""}
            onClick={() => {
              setDraft(String(n));
              setInvalid(false);
              onChange(n);
            }}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Modal({
  children,
  title,
  onClose,
}: {
  children: ReactNode;
  title: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    return () => {
      dialog?.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby={id}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const bounds = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < bounds.left ||
            e.clientX > bounds.right ||
            e.clientY < bounds.top ||
            e.clientY > bounds.bottom
          )
            onClose();
        }
      }}
    >
      <div className="modal-heading">
        <h2 id={id}>{title}</h2>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label={useTranslation().t("close")}
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Clock({ seconds }: { seconds: number }) {
  return (
    <>
      {Math.floor(seconds / 60)}:
      {String(Math.ceil(seconds % 60)).padStart(2, "0")}
    </>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Leaf size={32} strokeWidth={1.5} />
      <p>{children}</p>
    </div>
  );
}
export function DownMark() {
  return <ArrowDown size={16} aria-hidden="true" />;
}
