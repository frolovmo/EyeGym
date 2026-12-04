import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExerciseId } from "../core/models";
import { trajectory } from "../core/exercises";

export function TrajectoryPreview({
  id,
  speed,
  size,
  color,
}: {
  id: ExerciseId;
  speed: number;
  size: number;
  color: string;
}) {
  const { t } = useTranslation();
  const area = useRef<HTMLDivElement>(null),
    dot = useRef<HTMLSpanElement>(null);
  const [reduced, setReduced] = useState(
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (reduced) return;
    let frame = 0,
      elapsed = 0,
      previous = performance.now();
    const animate = (now: number) => {
      if (!document.hidden) elapsed += Math.min(100, now - previous) / 1000;
      previous = now;
      if (area.current && dot.current) {
        const p = trajectory(
          id,
          elapsed,
          speed,
          area.current.clientWidth,
          area.current.clientHeight,
          size,
        );
        dot.current.style.transform = `translate(${p.x}px, ${p.y}px)`;
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [id, speed, size, reduced]);
  return (
    <div className="trajectory-preview" ref={area}>
      {reduced ? (
        <p>{t("reducedMotion")}</p>
      ) : (
        <span
          ref={dot}
          className="tracking-dot"
          style={{ width: size, height: size, background: color }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
