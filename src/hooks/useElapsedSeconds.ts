import { useEffect, useState } from "react";

/** Counts whole seconds while `isRunning` is true and resets to zero when it stops. */
export function useElapsedSeconds(isRunning: boolean, tickMs = 1_000) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!isRunning) {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), tickMs);
    return () => window.clearInterval(timer);
  }, [isRunning, tickMs]);

  return elapsedSeconds;
}
