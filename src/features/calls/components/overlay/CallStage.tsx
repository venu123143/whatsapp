import { VideoStreamTile } from "@/features/calls/components/overlay/VideoStreamTile";
import { CALL_LAYOUTS, type CallLayout } from "@/features/calls/constants/calls.constants";
import { useDraggable } from "@/hooks/useDraggable";
import { cn } from "@/lib/utils/cn";

export interface CallParticipantView {
  stream: MediaStream | null;
  label: string;
  avatarUrl?: string;
  videoHidden?: boolean;
  audioMuted?: boolean;
}

interface CallStageProps {
  layout: CallLayout;
  remote: CallParticipantView;
  local: CallParticipantView & {
    mirrored: boolean;
    videoHidden: boolean;
    audioMuted: boolean;
  };
}

/** Renders the remote + local video tiles. Remount (e.g. `key={layout}`) to reset the dragged self-view. */
export function CallStage({ layout, remote, local }: CallStageProps) {
  const { position, isDragging, dragHandlers } = useDraggable();

  const remoteTile = (
    <VideoStreamTile
      stream={remote.stream}
      label={remote.label}
      avatarUrl={remote.avatarUrl}
      isConnecting={!remote.stream}
      videoHidden={remote.videoHidden}
      audioMuted={remote.audioMuted}
      className="size-full"
    />
  );

  const localTile = (
    <VideoStreamTile
      stream={local.stream}
      label={local.label}
      avatarUrl={local.avatarUrl}
      muted
      mirrored={local.mirrored}
      videoHidden={local.videoHidden}
      audioMuted={local.audioMuted}
      className="size-full"
    />
  );

  if (layout === CALL_LAYOUTS.GRID) {
    return (
      <div className="relative flex-1 my-3 overflow-hidden">
        <div className="grid h-full w-full grid-rows-2 md:grid-rows-1 md:grid-cols-2 gap-3">
          {remoteTile}
          {localTile}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex-1 my-3 overflow-hidden">
      <div className="relative size-full">
        {remoteTile}
        <div
          {...dragHandlers}
          style={{ transform: `translate3d(${position.x}px, ${position.y}px, 0)` }}
          className={cn(
            "absolute bottom-4 right-4 w-32 sm:w-48 md:w-56 aspect-[3/4] sm:aspect-video touch-none cursor-grab active:cursor-grabbing shadow-2xl rounded-2xl transition-shadow z-20",
            isDragging && "ring-2 ring-primary scale-[1.03]"
          )}
        >
          {localTile}
        </div>
      </div>
    </div>
  );
}
