import { useCallback, useEffect, useRef, useState } from "react";
import {
  MicIcon,
  PauseIcon,
  PlayIcon,
  SendHorizontalIcon,
  SquareIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { IconButton } from "@/components/shared/IconButton";
import { Button } from "@/components/ui/button";
import { useWaveSurfer } from "@/hooks/useWaveSurfer";
import { formatDurationClock } from "@/lib/utils/date";
import { blobToBase64 } from "@/lib/utils/file";
import { useAppDispatch, useAppSelector } from "@/store";
import { setVoiceRecording } from "@/store/slices/uiSlice";
import type { ChatConnection, ChatMessage } from "@/types/models";

function LiveAudioCanvas({
  stream,
  active,
}: {
  stream: MediaStream | null;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || !stream || !canvasRef.current) return;

    const audioCtx = new AudioContext();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);

    const bufferLen = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLen);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let rafId = 0;

    const renderFrame = () => {
      rafId = requestAnimationFrame(renderFrame);
      if (!ctx) return;
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barCount = 24;
      const barWidth = 3;
      const gap = (canvas.width - barCount * barWidth) / (barCount - 1);

      ctx.fillStyle = "#10b981";
      for (let i = 0; i < barCount; i++) {
        const value = dataArray[i % bufferLen] ?? 0;
        const barHeight = Math.max(4, (value / 255) * canvas.height);
        const x = i * (barWidth + gap);
        const y = (canvas.height - barHeight) / 2;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      void audioCtx.close();
    };
  }, [active, stream]);

  return (
    <canvas
      ref={canvasRef}
      width={150}
      height={28}
      className="shrink-0"
    />
  );
}

export function VoiceRecorderBar({ connection }: { connection: ChatConnection }) {
  const dispatch = useAppDispatch();
  const { sendChatMessage } = useSockets();
  const user = useAppSelector((s) => s.auth.user);

  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const { containerRef, isPlaying, togglePlay } = useWaveSurfer({
    audioUrl: previewUrl,
    isOutgoing: true,
    height: 28,
  });

  const stopTracks = useCallback((mediaStream: MediaStream | null) => {
    mediaStream?.getTracks().forEach((t) => t.stop());
  }, []);

  const startRecording = useCallback(async () => {
    try {
      chunksRef.current = [];
      setAudioBlob(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setSeconds(0);

      const userStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setStream(userStream);

      const recorder = new MediaRecorder(userStream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setAudioBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
        stopTracks(userStream);
        setStream(null);
      };

      recorder.start();
      setIsRecording(true);
    } catch {
      toast.error("Microphone permission denied or unavailable");
      dispatch(setVoiceRecording(false));
    }
  }, [dispatch, previewUrl, stopTracks]);

  useEffect(() => {
    void startRecording();
    return () => {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
    };
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const handleStopCapture = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleCancel = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    stopTracks(stream);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    dispatch(setVoiceRecording(false));
  };

  const handleSendVoiceNote = async () => {
    let targetBlob = audioBlob;

    if (isRecording && recorderRef.current) {
      targetBlob = await new Promise<Blob>((resolve) => {
        const rec = recorderRef.current!;
        rec.onstop = () => {
          const b = new Blob(chunksRef.current, {
            type: rec.mimeType || "audio/webm",
          });
          stopTracks(stream);
          resolve(b);
        };
        rec.stop();
        setIsRecording(false);
      });
    }

    if (!targetBlob || !user) {
      toast.error("No voice note captured");
      return;
    }

    const base64Audio = await blobToBase64(targetBlob);
    const nowIso = new Date().toISOString();

    const voiceMsg: ChatMessage = {
      clientTempId: `temp-voice-${Date.now()}`,
      room_id: connection.room_id,
      message: "audio",
      msgType: "audio",
      conn_type: connection.conn_type,
      date: nowIso,
      file: base64Audio,
      isMyMsg: true,
      seen: false,
      send: false,
      replyFor: null,
      sender: {
        id: user._id,
        mobile: user.mobile,
        name: user.name,
        profile: user.profile,
      },
    };

    sendChatMessage(voiceMsg);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    dispatch(setVoiceRecording(false));
  };

  return (
    <div className="flex items-center justify-between gap-2 border-t bg-sidebar-header px-3 py-2.5 pb-safe">
      <IconButton
        tooltip="Discard voice note"
        className="text-destructive hover:text-destructive hover:bg-destructive/10"
        onClick={handleCancel}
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
            onClick={handleStopCapture}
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
          onClick={() => void handleSendVoiceNote()}
          aria-label="Send voice message"
        >
          <SendHorizontalIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
}
