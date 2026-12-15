import type { ResolvedStep, SessionSnapshot } from "./models";
import { stepsAvailable, featureConfig } from "../config/features";

export class SessionEngine {
  private value: SessionSnapshot;
  private last: number;
  private notify: (state: SessionSnapshot) => void = () => {};
  constructor(
    steps: ResolvedStep[],
    programId: string,
    options: {
      countdown: boolean;
      autoNext: boolean;
      id: string;
      programName?: string;
    },
    private clock: () => number,
  ) {
    if (!steps.length) throw new Error("Empty session");
    if (!stepsAvailable(steps))
      throw new Error("Exercise unavailable in this edition");
    if (
      programId in featureConfig.programs &&
      !featureConfig.programs[programId as keyof typeof featureConfig.programs]
    )
      throw new Error("Program unavailable in this edition");
    this.last = clock();
    this.value = {
      ...options,
      programId,
      steps: structuredClone(steps),
      status: "IDLE",
      resumeStatus: "PREPARING",
      index: 0,
      elapsedMs: 0,
      activeMs: 0,
      completed: [],
      countdownMs: options.countdown ? 3000 : 0,
      awaitingInstruction: true,
      revision: 0,
      guidanceHeard: [],
    };
  }
  static restore(saved: SessionSnapshot, clock: () => number) {
    const engine = new SessionEngine(
      saved.steps,
      saved.programId,
      saved,
      clock,
    );
    const resumeStatus =
      saved.status === "RUNNING"
        ? "RUNNING"
        : saved.status === "PAUSED"
          ? saved.resumeStatus
          : "PREPARING";
    engine.value = {
      ...structuredClone(saved),
      status: "PAUSED",
      resumeStatus,
    };
    return engine;
  }
  subscribe(callback: (state: SessionSnapshot) => void) {
    this.notify = callback;
    return () => {
      this.notify = () => {};
    };
  }
  get snapshot() {
    return structuredClone(this.value);
  }
  markGuidance(key: string) {
    if (!this.value.guidanceHeard.includes(key)) {
      this.value.guidanceHeard.push(key);
      this.emit();
    }
  }
  get activeElapsed() {
    return (
      this.value.elapsedMs +
      (this.value.status === "RUNNING"
        ? Math.max(0, this.clock() - this.last)
        : 0)
    );
  }
  private emit() {
    this.notify(this.snapshot);
  }
  private prepare() {
    this.value.revision++;
    this.value.elapsedMs = 0;
    this.value.countdownMs = this.value.countdown ? 3000 : 0;
    this.value.awaitingInstruction = true;
    this.value.status = "PREPARING";
    this.value.resumeStatus = "PREPARING";
    this.last = this.clock();
  }
  start() {
    if (this.value.status !== "IDLE") return;
    this.prepare();
    this.emit();
  }
  instructionDone() {
    if (this.value.status !== "PREPARING" || !this.value.awaitingInstruction)
      return;
    this.value.awaitingInstruction = false;
    this.last = this.clock();
    if (!this.value.countdownMs) this.value.status = "RUNNING";
    this.emit();
  }
  tick() {
    const now = this.clock();
    const delta = Math.max(0, now - this.last);
    this.last = now;
    if (this.value.status === "PREPARING" && !this.value.awaitingInstruction) {
      this.value.countdownMs = Math.max(0, this.value.countdownMs - delta);
      if (this.value.countdownMs === 0) this.value.status = "RUNNING";
      this.emit();
    } else if (this.value.status === "RUNNING") {
      const remaining =
        this.value.steps[this.value.index].duration * 1000 -
        this.value.elapsedMs;
      const consumed = Math.min(delta, remaining);
      this.value.elapsedMs += consumed;
      this.value.activeMs += consumed;
      if (
        this.value.elapsedMs >=
        this.value.steps[this.value.index].duration * 1000
      ) {
        if (!this.value.completed.includes(this.value.index))
          this.value.completed.push(this.value.index);
        this.advance();
      }
      this.emit();
    }
  }
  private advance() {
    if (this.value.index === this.value.steps.length - 1) {
      this.value.status = this.value.completed.length
        ? "COMPLETED"
        : "CANCELLED";
      return;
    }
    this.value.index++;
    this.prepare();
    if (!this.value.autoNext) this.value.status = "PAUSED";
  }
  pause() {
    if (this.value.status !== "RUNNING" && this.value.status !== "PREPARING")
      return;
    this.tick();
    if (this.value.status !== "RUNNING" && this.value.status !== "PREPARING")
      return;
    this.value.resumeStatus = this.value.status;
    this.value.status = "PAUSED";
    this.emit();
  }
  resume() {
    if (this.value.status !== "PAUSED") return;
    this.value.status = this.value.resumeStatus;
    this.last = this.clock();
    this.emit();
  }
  next() {
    if (this.finished || this.value.status === "IDLE") return;
    const index = this.value.index;
    this.pause();
    if (this.finished || this.value.index !== index) return;
    this.advance();
    this.emit();
  }
  previous() {
    if (this.finished || this.value.index === 0) return;
    this.pause();
    if (this.finished) return;
    this.value.index--;
    this.prepare();
    this.emit();
  }
  restart() {
    if (this.finished) return;
    this.pause();
    if (this.finished) return;
    this.value.completed = this.value.completed.filter(
      (index) => index !== this.value.index,
    );
    this.prepare();
    this.emit();
  }
  replay() {
    if (this.finished) return;
    this.pause();
    if (this.finished) return;
    this.value.awaitingInstruction = true;
    this.value.resumeStatus = "PREPARING";
    this.value.countdownMs = this.value.countdown ? 3000 : 0;
    this.emit();
  }
  cancel() {
    if (this.finished) return;
    this.pause();
    if (this.finished) return;
    this.value.status = "CANCELLED";
    this.emit();
  }
  get finished() {
    return (
      this.value.status === "COMPLETED" || this.value.status === "CANCELLED"
    );
  }
}
