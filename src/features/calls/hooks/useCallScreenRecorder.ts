import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { CALLS_CONFIG } from "@/features/calls/constants/calls.constants";

export function useCallScreenRecorder() {
  const [isRecordingCall, setIsRecordingCall] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const toggleRecordCall = useCallback(async () => {
    if (isRecordingCall && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecordingCall(false);
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(displayStream, {
        mimeType: CALLS_CONFIG.RECORDER_MIME_TYPE,
      });
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        displayStream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, {
          type: CALLS_CONFIG.RECORDER_MIME_TYPE,
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `whatsapp-call-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setIsRecordingCall(false);
      };

      displayStream.getVideoTracks()[0].onended = () => {
        if (recorder.state !== "inactive") recorder.stop();
      };

      recorder.start(CALLS_CONFIG.RECORDER_TIMESLICE_MS);
      setIsRecordingCall(true);
    } catch {
      toast.error("Screen recording cancelled or not supported");
    }
  }, [isRecordingCall]);

  return { isRecordingCall, toggleRecordCall };
}
