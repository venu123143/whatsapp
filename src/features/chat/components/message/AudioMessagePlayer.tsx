import { PauseIcon, PlayIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { DeliveryTick } from "@/features/chat/components/message/DeliveryTick";
import { useWaveSurfer } from "@/hooks/useWaveSurfer";
import { formatDurationClock, formatMessageTime } from "@/lib/utils/date";
import type { ChatMessage } from "@/types/models";

interface AudioMessagePlayerProps {
  message: ChatMessage;
  recipientOnline?: boolean;
}

export function AudioMessagePlayer({
  message,
  recipientOnline = false,
}: AudioMessagePlayerProps) {
  const {
    containerRef,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    togglePlay,
    cyclePlaybackRate,
  } = useWaveSurfer({
    audioUrl: message.file,
    isOutgoing: message.isMyMsg,
  });

  return (
    <div className="flex flex-col gap-1 min-w-[230px] sm:min-w-[270px] py-0.5">
      <div className="flex items-center gap-2.5">
        <UserAvatar
          src={message.sender?.profile}
          name={message.sender?.name || message.sender?.mobile}
          size="sm"
        />

        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={togglePlay}
          className="shrink-0 rounded-full bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20"
          aria-label={isPlaying ? "Pause voice note" : "Play voice note"}
        >
          {isPlaying ? (
            <PauseIcon className="size-4 fill-current" />
          ) : (
            <PlayIcon className="size-4 fill-current ml-0.5" />
          )}
        </Button>

        <div ref={containerRef} className="flex-1 min-w-[110px]" />

        <button
          type="button"
          onClick={cyclePlaybackRate}
          className="shrink-0 rounded-full bg-black/12 dark:bg-white/12 px-2 py-0.5 text-[10px] font-semibold hover:opacity-80 cursor-pointer"
          title="Playback speed"
        >
          {playbackRate}x
        </button>
      </div>

      <div className="flex items-center justify-between pl-11 text-[11px] opacity-75">
        <span>{formatDurationClock(isPlaying ? currentTime : duration)}</span>
        <span className="inline-flex items-center gap-1">
          {formatMessageTime(message.date)}
          {message.isMyMsg && (
            <DeliveryTick
              sent={message.send}
              seen={message.seen}
              status={message.status}
              recipientOnline={recipientOnline}
            />
          )}
        </span>
      </div>
    </div>
  );
}
