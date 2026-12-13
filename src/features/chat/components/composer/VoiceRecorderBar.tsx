import {
  MicIcon,
  PauseIcon,
  PlayIcon,
  SendHorizontalIcon,
  SquareIcon,
  Trash2Icon,
} from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import { Button } from "@/components/ui/button";
import { LiveAudioCanvas } from "@/features/chat/components/composer/LiveAudioCanvas";
import { VOICE_VISUALIZER_CONFIG } from "@/features/chat/constants/chat.constants";
import { useVoiceRecorder } from "@/features/chat/hooks/useVoiceRecorder";
import { useWaveSurfer } from "@/hooks/useWaveSurfer";
import { formatDurationClock } from "@/lib/utils/date";
import type { ChatConnection } from "@/types/models";

export function VoiceRecorderBar({ connection }: { connection: ChatConnection }) {
  const {
    isRecording,
    seconds,
    previewUrl,
    stream,
    startRecording,
    pauseCapture,
    cancelRecording,
    sendVoiceNote,
  } = useVoiceRecorder(connection);

  const { containerRef, isPlaying, togglePlay } = useWaveSurfer({
    audioUrl: previewUrl,
    isOutgoing: true,
    height: VOICE_VISUALIZER_CONFIG.CANVAS_HEIGHT,
  });

  return (
    <div className="flex items-center justify-between gap-2 border-t bg-sidebar-header px-3 py-2.5 pb-safe">
      <IconButton
        tooltip="Discard voice note"
        className="text-destructive hover:text-destructive hover:bg-destructive/10"
        onClick={cancelRecording}
      >
        <Trash2Icon className="size-4.5" />
      </IconButton>

      <div className="flex flex-1 items-center justify-center gap-3 rounded-full border bg-background px-4 py-1.5 max-w-md mx-auto">
        {isRecording ? (
          <>
            <span className="size-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
            <span className="text-xs font-mono font-semibold tabular-nums">
              {formatDurationClock(seconds)}
            </span>
            <LiveAudioCanvas stream={stream} active={isRecording} />
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={togglePlay}
              className="text-primary hover:opacity-80 cursor-pointer"
            >
              {isPlaying ? (
                <PauseIcon className="size-4 fill-current" />
              ) : (
                <PlayIcon className="size-4 fill-current" />
              )}
            </button>
            <div ref={containerRef} className="flex-1 min-w-[120px]" />
            <span className="text-xs font-mono text-muted-foreground tabular-nums">
              {formatDurationClock(seconds)}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {isRecording ? (
          <IconButton
            tooltip="Pause & preview"
            variant="outline"
            onClick={pauseCapture}
          >
            <SquareIcon className="size-3.5 fill-red-500 text-red-500" />
          </IconButton>
        ) : (
          <IconButton
            tooltip="Re-record"
            variant="outline"
            onClick={() => void startRecording()}
          >
            <MicIcon className="size-4 text-primary" />
          </IconButton>
        )}

        <Button
          type="button"
          size="icon"
          onClick={() => void sendVoiceNote()}
          aria-label="Send voice message"
        >
          <SendHorizontalIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
}
