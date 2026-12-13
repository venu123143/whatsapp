import { VOICE_VISUALIZER_CONFIG } from "@/features/chat/constants/chat.constants";
import { useAudioFrequencyCanvas } from "@/features/chat/hooks/useAudioFrequencyCanvas";

interface LiveAudioCanvasProps {
  stream: MediaStream | null;
  active: boolean;
}

export function LiveAudioCanvas({ stream, active }: LiveAudioCanvasProps) {
  const canvasRef = useAudioFrequencyCanvas(stream, active);

  return (
    <canvas
      ref={canvasRef}
      width={VOICE_VISUALIZER_CONFIG.CANVAS_WIDTH}
      height={VOICE_VISUALIZER_CONFIG.CANVAS_HEIGHT}
      className="shrink-0"
    />
  );
}
