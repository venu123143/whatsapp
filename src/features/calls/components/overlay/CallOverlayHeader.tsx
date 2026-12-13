import {
  CircleDotIcon,
  LayoutGridIcon,
  Maximize2Icon,
  Minimize2Icon,
  PictureInPicture2Icon,
  SquareIcon,
} from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CALL_LAYOUT_OPTIONS,
  CALL_LAYOUTS,
  type CallLayout,
} from "@/features/calls/constants/calls.constants";
import { formatDurationClock } from "@/lib/utils/date";

const LAYOUT_ICONS = {
  [CALL_LAYOUTS.SPOTLIGHT]: PictureInPicture2Icon,
  [CALL_LAYOUTS.GRID]: LayoutGridIcon,
} as const;

const OVERLAY_ACTION_CLASSNAME = "bg-zinc-900/90 text-white hover:bg-zinc-800";
const LAYOUT_TRIGGER_CLASSNAME =
  "data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs gap-1.5";

interface CallOverlayHeaderProps {
  isConnecting: boolean;
  elapsedSeconds: number;
  layout: CallLayout;
  onLayoutChange: (layout: CallLayout) => void;
  isRecording: boolean;
  onToggleRecording: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function CallOverlayHeader({
  isConnecting,
  elapsedSeconds,
  layout,
  onLayoutChange,
  isRecording,
  onToggleRecording,
  isFullscreen,
  onToggleFullscreen,
}: CallOverlayHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3 z-20">
      <div className="flex items-center gap-2.5">
        <Badge className="bg-zinc-800/90 text-zinc-100 border-white/10 px-3 py-1 font-mono text-xs">
          {isConnecting ? "Ringing..." : formatDurationClock(elapsedSeconds)}
        </Badge>
        {isRecording && (
          <Badge variant="destructive" className="animate-pulse gap-1">
            <CircleDotIcon className="size-3" />
            REC
          </Badge>
        )}
      </div>

      <Tabs value={layout} onValueChange={(value) => onLayoutChange(value as CallLayout)}>
        <TabsList className="bg-zinc-900 border border-white/10 text-zinc-400">
          {CALL_LAYOUT_OPTIONS.map(({ value, label }) => {
            const Icon = LAYOUT_ICONS[value];
            return (
              <TabsTrigger key={value} value={value} className={LAYOUT_TRIGGER_CLASSNAME}>
                <Icon className="size-3.5" />
                {label}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      <div className="flex items-center gap-1.5">
        <IconButton
          tooltip={isRecording ? "Stop recording" : "Record call"}
          className={`hidden sm:inline-flex ${OVERLAY_ACTION_CLASSNAME}`}
          onClick={onToggleRecording}
        >
          {isRecording ? (
            <SquareIcon className="size-4 fill-red-500 text-red-500" />
          ) : (
            <CircleDotIcon className="size-4" />
          )}
        </IconButton>

        <IconButton
          tooltip={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          className={OVERLAY_ACTION_CLASSNAME}
          onClick={onToggleFullscreen}
        >
          {isFullscreen ? <Minimize2Icon className="size-4" /> : <Maximize2Icon className="size-4" />}
        </IconButton>
      </div>
    </header>
  );
}
