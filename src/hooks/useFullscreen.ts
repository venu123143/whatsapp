import { useCallback, useEffect, useRef, useState } from "react";

/** Toggles the Fullscreen API for a referenced element and tracks the real state (incl. Esc key exits). */
export function useFullscreen<T extends HTMLElement>() {
  const targetRef = useRef<T | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => setIsFullscreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
      return;
    }
    await targetRef.current?.requestFullscreen().catch(() => undefined);
  }, []);

  return { targetRef, isFullscreen, toggleFullscreen };
}
