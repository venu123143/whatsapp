import { useCallback, useEffect, useRef, useState } from "react";
import {
  CameraIcon,
  CheckIcon,
  DownloadIcon,
  Loader2Icon,
  RefreshCwIcon,
  RotateCcwIcon,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/shared/IconButton";
import { revokeObjectUrlSafe } from "@/lib/utils/file";

interface CameraCaptureDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  onCapture: (file: File) => void;
  quality?: number;
}

export function CameraCaptureDialog({
  open,
  onOpenChange,
  title = "Take a Photo",
  description = "Position yourself in the frame and capture a clear photo.",
  onCapture,
  quality = 0.9,
}: CameraCaptureDialogProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const capturedUrlRef = useRef<string | null>(null);

  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const clearCaptured = useCallback(() => {
    revokeObjectUrlSafe(capturedUrlRef.current);
    capturedUrlRef.current = null;
    setCapturedUrl(null);
    setCapturedFile(null);
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "user" | "environment") => {
      stopCamera();
      setIsStarting(true);
      setErrorMsg(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: mode,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        setErrorMsg("Camera access was denied or no camera was detected.");
      } finally {
        setIsStarting(false);
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    if (open && !capturedUrl) {
      void startCamera(facingMode);
    } else if (!open) {
      stopCamera();
      clearCaptured();
      setErrorMsg(null);
    }
    return () => stopCamera();
  }, [open, facingMode, capturedUrl, startCamera, stopCamera, clearCaptured]);

  useEffect(() => () => revokeObjectUrlSafe(capturedUrlRef.current), []);

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `capture-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        const objectUrl = URL.createObjectURL(blob);
        revokeObjectUrlSafe(capturedUrlRef.current);
        capturedUrlRef.current = objectUrl;
        setCapturedFile(file);
        setCapturedUrl(objectUrl);
        stopCamera();
      },
      "image/jpeg",
      quality
    );
  };

  const handleConfirm = () => {
    if (!capturedFile) return;
    onCapture(capturedFile);
    onOpenChange(false);
  };

  const handleDownload = () => {
    if (!capturedUrl) return;
    const link = document.createElement("a");
    link.href = capturedUrl;
    link.download = capturedFile?.name ?? `photo-${Date.now()}.jpg`;
    link.click();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl p-0 overflow-hidden gap-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="relative aspect-[4/3] w-full bg-black flex items-center justify-center overflow-hidden">
          {capturedUrl ? (
            <img
              src={capturedUrl}
              alt="Captured preview"
              className="size-full object-cover"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="size-full object-cover"
                style={{
                  transform: facingMode === "user" ? "scaleX(-1)" : "none",
                }}
              />
              {isStarting && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white">
                  <Loader2Icon className="size-8 animate-spin" />
                </div>
              )}
              {errorMsg && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center text-white">
                  <p className="text-sm text-red-400 font-medium">{errorMsg}</p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void startCamera(facingMode)}
                  >
                    Try Again
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between p-4 bg-card border-t">
          {!capturedUrl ? (
            <>
              <IconButton
                tooltip="Switch camera"
                variant="outline"
                onClick={() =>
                  setFacingMode((m) => (m === "user" ? "environment" : "user"))
                }
              >
                <RefreshCwIcon className="size-4" />
              </IconButton>
              <Button
                size="lg"
                disabled={isStarting || Boolean(errorMsg)}
                onClick={handleSnap}
                className="rounded-full px-6"
              >
                <CameraIcon className="size-4" />
                Capture
              </Button>
              <div className="w-9" />
            </>
          ) : (
            <>
              <Button variant="outline" onClick={clearCaptured}>
                <RotateCcwIcon className="size-4" />
                Retake
              </Button>
              <div className="flex items-center gap-2">
                <IconButton
                  tooltip="Download photo"
                  variant="outline"
                  onClick={handleDownload}
                >
                  <DownloadIcon className="size-4" />
                </IconButton>
                <Button onClick={handleConfirm}>
                  <CheckIcon className="size-4" />
                  Use Photo
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
