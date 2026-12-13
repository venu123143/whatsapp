import { useEffect, useRef } from "react";
import { VOICE_VISUALIZER_CONFIG } from "@/features/chat/constants/chat.constants";

export function useAudioFrequencyCanvas(
  stream: MediaStream | null,
  active: boolean
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || !stream || !canvasRef.current) return;

    const audioCtx = new AudioContext();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = VOICE_VISUALIZER_CONFIG.FFT_SIZE;
    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let rafId = 0;

    const renderFrame = () => {
      rafId = requestAnimationFrame(renderFrame);
      if (!ctx) return;
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const { BAR_COUNT, BAR_WIDTH, BAR_MIN_HEIGHT, BAR_RADIUS, BAR_COLOR } =
        VOICE_VISUALIZER_CONFIG;
      const gap = (canvas.width - BAR_COUNT * BAR_WIDTH) / (BAR_COUNT - 1);

      ctx.fillStyle = BAR_COLOR;
      for (let i = 0; i < BAR_COUNT; i++) {
        const value = dataArray[i % bufferLength] ?? 0;
        const barHeight = Math.max(
          BAR_MIN_HEIGHT,
          (value / 255) * canvas.height
        );
        const x = i * (BAR_WIDTH + gap);
        const y = (canvas.height - barHeight) / 2;
        ctx.beginPath();
        ctx.roundRect(x, y, BAR_WIDTH, barHeight, BAR_RADIUS);
        ctx.fill();
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      void audioCtx.close();
    };
  }, [active, stream]);

  return canvasRef;
}
