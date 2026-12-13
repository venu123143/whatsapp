import { useEffect, useRef } from "react";
import { Loader2Icon, MicOffIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

interface VideoStreamTileProps {
  stream: MediaStream | null;
  label: string;
  avatarUrl?: string | null;
  muted?: boolean;
  mirrored?: boolean;
  videoHidden?: boolean;
  audioMuted?: boolean;
  isConnecting?: boolean;
  className?: string;
}

export function VideoStreamTile({
  stream,
  label,
  avatarUrl,
  muted = false,
  mirrored = false,
  videoHidden = false,
  audioMuted = false,
  isConnecting = false,
  className,
}: VideoStreamTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (stream && !videoHidden) {
      el.srcObject = stream;
      void el.play().catch(() => undefined);
    } else {
      el.srcObject = null;
    }
  }, [stream, videoHidden]);

  const showPlaceholder = !stream || videoHidden;

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-2xl bg-zinc-900 border border-white/10 select-none",
        className
      )}
    >
      {!showPlaceholder ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted}
          className="size-full object-cover"
          style={{ transform: mirrored ? "scaleX(-1)" : "none" }}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 text-zinc-300">
          <UserAvatar src={avatarUrl} name={label} size="xl" />
          {isConnecting && (
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Loader2Icon className="size-3.5 animate-spin text-primary" />
              <span>Connecting video...</span>
            </div>
          )}
        </div>
      )}

      {/* Overlay Name Tag */}
      <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
        <Badge className="bg-black/60 text-white backdrop-blur-xs border-white/10 font-medium">
          {label}
        </Badge>
        {audioMuted && (
          <span className="flex size-6 items-center justify-center rounded-full bg-red-500/90 text-white">
            <MicOffIcon className="size-3.5" />
          </span>
        )}
      </div>
    </div>
  );
}
