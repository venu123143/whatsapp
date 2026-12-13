import { useCallback, useEffect, useState } from "react";
import { STATUS_PLAYER_CONFIG } from "@/features/status/constants/status.constants";
import { useAppDispatch } from "@/store";
import { markStoryViewed } from "@/store/slices/statusSlice";
import type { StatusStory } from "@/types/models";

export function useStoryPlayer(
  story: StatusStory | null,
  onClose: () => void
) {
  const dispatch = useAppDispatch();
  const [slideIndex, setSlideIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (story) {
      setSlideIndex(0);
      setElapsed(0);
      setIsPaused(false);
      dispatch(markStoryViewed(story.id));
    }
  }, [story, dispatch]);

  const goNext = useCallback(() => {
    if (!story) return;
    setElapsed(0);
    if (slideIndex < story.slides.length - 1) {
      setSlideIndex((idx) => idx + 1);
    } else {
      onClose();
    }
  }, [onClose, slideIndex, story]);

  const goPrev = useCallback(() => {
    if (!story) return;
    setElapsed(0);
    if (slideIndex > 0) setSlideIndex((idx) => idx - 1);
  }, [slideIndex, story]);

  useEffect(() => {
    if (!story || isPaused) return;
    const interval = window.setInterval(() => {
      setElapsed((prev) => prev + STATUS_PLAYER_CONFIG.TICK_STEP_SEC);
    }, STATUS_PLAYER_CONFIG.TICK_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [story, isPaused]);

  // Advance outside the state updater: updaters must stay pure (StrictMode runs them twice).
  useEffect(() => {
    if (elapsed >= STATUS_PLAYER_CONFIG.SLIDE_DURATION_SEC) goNext();
  }, [elapsed, goNext]);

  useEffect(() => {
    if (!story) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === " ") {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [story, goNext, goPrev]);

  const getSegmentProgress = useCallback(
    (idx: number) => {
      if (idx < slideIndex) return 100;
      if (idx > slideIndex) return 0;
      return Math.min(
        100,
        (elapsed / STATUS_PLAYER_CONFIG.SLIDE_DURATION_SEC) * 100
      );
    },
    [elapsed, slideIndex]
  );

  return {
    slideIndex,
    isPaused,
    setIsPaused,
    goNext,
    goPrev,
    getSegmentProgress,
  };
}
