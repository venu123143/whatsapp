import { useCallback, useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import { WAVESURFER_DEFAULTS } from "@/constants/constant";

type PlaybackRate = (typeof WAVESURFER_DEFAULTS.PLAYBACK_RATES)[number];

interface UseWaveSurferOptions {
  audioUrl?: string | null;
  isOutgoing?: boolean;
  height?: number;
}

export function useWaveSurfer({
  audioUrl,
  isOutgoing = false,
  height = WAVESURFER_DEFAULTS.DEFAULT_HEIGHT,
}: UseWaveSurferOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const waveSurferRef = useRef<WaveSurfer | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>(1);

  useEffect(() => {
    if (!containerRef.current || !audioUrl) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: isOutgoing
        ? WAVESURFER_DEFAULTS.OUTGOING_WAVE_COLOR
        : WAVESURFER_DEFAULTS.INCOMING_WAVE_COLOR,
      progressColor: isOutgoing
        ? WAVESURFER_DEFAULTS.OUTGOING_PROGRESS_COLOR
        : WAVESURFER_DEFAULTS.INCOMING_PROGRESS_COLOR,
      cursorColor: "transparent",
      barWidth: WAVESURFER_DEFAULTS.BAR_WIDTH,
      barGap: WAVESURFER_DEFAULTS.BAR_GAP,
      barRadius: WAVESURFER_DEFAULTS.BAR_RADIUS,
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
    const rates = WAVESURFER_DEFAULTS.PLAYBACK_RATES;
    const currentIdx = rates.indexOf(playbackRate);
    const nextRate = rates[(currentIdx + 1) % rates.length];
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
