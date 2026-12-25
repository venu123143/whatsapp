import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { VOICE_VISUALIZER_CONFIG } from "@/constants/constant";
import { createOptimisticChatMessage } from "@/features/chat/utils/messageFactory";
import { uploadSingleFileToS3 } from "@/lib/api/services/uploadService";
import { revokeObjectUrlSafe } from "@/lib/utils/file";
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
    revokeObjectUrlSafe(previewUrlRef.current);
    previewUrlRef.current = null;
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

    try {
      const mimeType = targetBlob.type || VOICE_VISUALIZER_CONFIG.FALLBACK_AUDIO_MIME;
      const ext = mimeType.includes("ogg") ? "ogg" : mimeType.includes("mp4") ? "m4a" : "webm";
      const audioFile = new File([targetBlob], `voice-note-${Date.now()}.${ext}`, {
        type: mimeType,
      });

      const uploaded = await uploadSingleFileToS3(audioFile, { compressImages: false });
      const voiceMsg = createOptimisticChatMessage({
        connection,
        sender: user,
        msgType: "audio",
        file: uploaded.url,
      });

      sendChatMessage(voiceMsg);
      revokePreview();
      dispatch(setVoiceRecording(false));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload voice note");
    }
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
