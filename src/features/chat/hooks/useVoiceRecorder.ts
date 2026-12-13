import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { VOICE_VISUALIZER_CONFIG } from "@/features/chat/constants/chat.constants";
import { createOptimisticChatMessage } from "@/features/chat/utils/messageFactory";
import { blobToBase64 } from "@/lib/utils/file";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectCurrentUser } from "@/store/selectors";
import { setVoiceRecording } from "@/store/slices/uiSlice";
import type { ChatConnection } from "@/types/models";

export function useVoiceRecorder(connection: ChatConnection) {
  const dispatch = useAppDispatch();
  const { sendChatMessage } = useSockets();
  const user = useAppSelector(selectCurrentUser);

  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    previewUrlRef.current = previewUrl;
  }, [previewUrl]);

  const stopTracks = useCallback((mediaStream: MediaStream | null) => {
    mediaStream?.getTracks().forEach((t) => t.stop());
  }, []);

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      chunksRef.current = [];
      setAudioBlob(null);
      revokePreview();
      setPreviewUrl(null);
      setSeconds(0);

      const userStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      setStream(userStream);

      const recorder = new MediaRecorder(userStream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || VOICE_VISUALIZER_CONFIG.FALLBACK_AUDIO_MIME,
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
  }, [dispatch, revokePreview, stopTracks]);

  useEffect(() => {
    void startRecording();
    return () => {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      revokePreview();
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

  const pauseCapture = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
      setIsRecording(false);
    }
  }, []);

  const cancelRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    stopTracks(stream);
    revokePreview();
    dispatch(setVoiceRecording(false));
  }, [dispatch, revokePreview, stopTracks, stream]);

  const sendVoiceNote = useCallback(async () => {
    let targetBlob = audioBlob;

    if (isRecording && recorderRef.current) {
      targetBlob = await new Promise<Blob>((resolve) => {
        const rec = recorderRef.current!;
        rec.onstop = () => {
          const blob = new Blob(chunksRef.current, {
            type: rec.mimeType || VOICE_VISUALIZER_CONFIG.FALLBACK_AUDIO_MIME,
          });
          stopTracks(stream);
          resolve(blob);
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
    const voiceMsg = createOptimisticChatMessage({
      connection,
      sender: user,
      msgType: "audio",
      file: base64Audio,
    });

    sendChatMessage(voiceMsg);
    revokePreview();
    dispatch(setVoiceRecording(false));
  }, [
    audioBlob,
    connection,
    dispatch,
    isRecording,
    revokePreview,
    sendChatMessage,
    stopTracks,
    stream,
    user,
  ]);

  return {
    isRecording,
    seconds,
    previewUrl,
    stream,
    startRecording,
    pauseCapture,
    cancelRecording,
    sendVoiceNote,
  };
}
