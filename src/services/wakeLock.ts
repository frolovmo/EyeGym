// A platform adapter; denial (e.g. Low Power Mode) never blocks training.
export type WakeLockState = "idle" | "active" | "unavailable";
export function keepScreenAwake(onState: (state: WakeLockState) => void) {
  let sentinel: WakeLockSentinel | null = null;
  let disposed = false,
    requesting = false;
  const acquire = async () => {
    if (
      disposed ||
      document.hidden ||
      requesting ||
      (sentinel && !sentinel.released)
    )
      return;
    if (!("wakeLock" in navigator)) {
      onState("unavailable");
      return;
    }
    requesting = true;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (disposed || document.hidden) {
        await lock.release();
        return;
      }
      sentinel = lock;
      onState("active");
      lock.addEventListener("release", () => {
        if (!disposed) onState("unavailable");
      });
    } catch {
      if (!disposed) onState("unavailable");
    } finally {
      requesting = false;
    }
  };
  const visibility = () => {
    if (!document.hidden) void acquire();
  };
  document.addEventListener("visibilitychange", visibility);
  void acquire();
  return () => {
    disposed = true;
    document.removeEventListener("visibilitychange", visibility);
    void sentinel?.release().catch(() => {});
  };
}
