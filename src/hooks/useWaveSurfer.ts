import { useCallback, useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";

interface UseWaveSurferOptions {
  audioUrl?: string | null;
  isOutgoing?: boolean;
  height?: number;
}

export function useWaveSurfer({
  audioUrl,
  isOutgoing = false,
  height = 32,
}: UseWaveSurferOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const waveSurferRef = useRef<WaveSurfer | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);

  useEffect(() => {
    if (!containerRef.current || !audioUrl) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: isOutgoing ? "rgba(255,255,255,0.42)" : "rgba(134,150,160,0.45)",
      progressColor: isOutgoing ? "#34d399" : "#10b981",
      cursorColor: "transparent",
      barWidth: 2.5,
      barGap: 2,
      barRadius: 3,
      height,
      normalize: true,
    });

    waveSurferRef.current = ws;

    ws.on("ready", () => {
      setDuration(ws.getDuration());
      setIsReady(true);
    });
    ws.on("timeupdate", (time) => setCurrentTime(time));
    ws.on("play", () => setIsPlaying(true));
    ws.on("pause", () => setIsPlaying(false));
    ws.on("finish", () => {
      setIsPlaying(false);
      setCurrentTime(0);
    });

    ws.load(audioUrl).catch(() => {
      setIsReady(false);
    });

    return () => {
      ws.destroy();
      waveSurferRef.current = null;
      setIsPlaying(false);
      setIsReady(false);
    };
  }, [audioUrl, height, isOutgoing]);

  const togglePlay = useCallback(() => {
    waveSurferRef.current?.playPause();
  }, []);

  const cyclePlaybackRate = useCallback(() => {
    const nextRate: 1 | 1.5 | 2 =
      playbackRate === 1 ? 1.5 : playbackRate === 1.5 ? 2 : 1;
    setPlaybackRate(nextRate);
    waveSurferRef.current?.setPlaybackRate(nextRate);
  }, [playbackRate]);

  return {
    containerRef,
    isPlaying,
    isReady,
    currentTime,
    duration,
    playbackRate,
    togglePlay,
    cyclePlaybackRate,
  };
}
