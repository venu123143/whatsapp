import type { ReactNode } from "react";
import {
  MessageSquareIcon,
  MicIcon,
  MicOffIcon,
  PhoneOffIcon,
  RefreshCwIcon,
  VideoIcon,
  VideoOffIcon,
} from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

const CONTROL_IDLE_CLASSNAME = "bg-zinc-800 text-white hover:bg-zinc-700";
const CONTROL_OFF_CLASSNAME = "bg-red-500/20 text-red-400 hover:bg-red-500/30";

interface ToggleControlProps {
  isOff: boolean;
  offTooltip: string;
  onTooltip: string;
  offIcon: ReactNode;
  onIcon: ReactNode;
  onToggle: () => void;
}

function ToggleControl({ isOff, offTooltip, onTooltip, offIcon, onIcon, onToggle }: ToggleControlProps) {
  return (
    <IconButton
      tooltip={isOff ? offTooltip : onTooltip}
      size="icon-lg"
      className={cn(isOff ? CONTROL_OFF_CLASSNAME : CONTROL_IDLE_CLASSNAME)}
      onClick={onToggle}
    >
      {isOff ? offIcon : onIcon}
    </IconButton>
  );
}

interface CallControlsBarProps {
  isAudioMuted: boolean;
  isVideoMuted: boolean;
  hasUnreadChat: boolean;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onFlipCamera: () => void;
  onOpenChat: () => void;
  onEndCall: () => void;
}

export function CallControlsBar({
  isAudioMuted,
  isVideoMuted,
  hasUnreadChat,
  onToggleAudio,
  onToggleVideo,
  onFlipCamera,
  onOpenChat,
  onEndCall,
}: CallControlsBarProps) {
  return (
    <footer className="flex items-center justify-center pb-safe z-20">
      <div className="flex items-center gap-2.5 sm:gap-3.5 rounded-full border border-white/10 bg-zinc-900/90 backdrop-blur-md px-4 py-2.5 shadow-2xl">
        <ToggleControl
          isOff={isAudioMuted}
          offTooltip="Unmute microphone"
          onTooltip="Mute microphone"
          offIcon={<MicOffIcon className="size-5" />}
          onIcon={<MicIcon className="size-5" />}
          onToggle={onToggleAudio}
        />
        <ToggleControl
          isOff={isVideoMuted}
          offTooltip="Turn on camera"
          onTooltip="Turn off camera"
          offIcon={<VideoOffIcon className="size-5" />}
          onIcon={<VideoIcon className="size-5" />}
          onToggle={onToggleVideo}
        />

        <IconButton
          tooltip="Flip camera"
          size="icon-lg"
          className={CONTROL_IDLE_CLASSNAME}
          onClick={onFlipCamera}
        >
          <RefreshCwIcon className="size-5" />
        </IconButton>

        <div className="relative">
          <IconButton
            tooltip="In-call chat"
            size="icon-lg"
            className={CONTROL_IDLE_CLASSNAME}
            onClick={onOpenChat}
          >
            <MessageSquareIcon className="size-5" />
          </IconButton>
          {hasUnreadChat && (
            <span className="pointer-events-none absolute top-1 right-1 size-2.5 rounded-full bg-primary" />
          )}
        </div>

        <Button
          type="button"
          variant="destructive"
          size="icon-lg"
          onClick={onEndCall}
          aria-label="End call"
          className="rounded-full px-6 w-auto gap-2"
        >
          <PhoneOffIcon className="size-5" />
          <span className="hidden sm:inline text-sm font-semibold">End</span>
        </Button>
      </div>
    </footer>
  );
}
