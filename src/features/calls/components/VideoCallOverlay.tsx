import { useEffect, useMemo, useRef, useState } from "react";
import {
  CircleDotIcon,
  LayoutGridIcon,
  Maximize2Icon,
  MessageSquareIcon,
  MicIcon,
  MicOffIcon,
  Minimize2Icon,
  PhoneOffIcon,
  PictureInPicture2Icon,
  RefreshCwIcon,
  SendHorizontalIcon,
  SquareIcon,
  VideoIcon,
  VideoOffIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useCallSession } from "@/app/providers/CallSessionProvider";
import { IconButton } from "@/components/shared/IconButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VideoStreamTile } from "@/features/calls/components/VideoStreamTile";
import { useDraggable } from "@/hooks/useDraggable";
import { cn } from "@/lib/utils/cn";
import { formatDurationClock } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppSelector } from "@/store";

export function VideoCallOverlay() {
  const {
    localStream,
    remoteStream,
    isFrontCamera,
    isAudioMuted,
    isVideoMuted,
    callMessages,
    endActiveCall,
    toggleMuteAudio,
    toggleMuteVideo,
    flipCamera,
    sendInCallChatMessage,
  } = useCallSession();

  const { isInCall, isConnectingCall, activeCallRoomId } = useAppSelector(
    (s) => s.calls
  );
  const connections = useAppSelector((s) => s.chat.connections);
  const user = useAppSelector((s) => s.auth.user);

  const [layout, setLayout] = useState<"grid" | "pip">("pip");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRecordingCall, setIsRecordingCall] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const { position, isDragging, resetPosition, dragHandlers } = useDraggable();

  const peerConnectionRoom = useMemo(
    () => connections.find((c) => c.room_id === activeCallRoomId) ?? null,
    [connections, activeCallRoomId]
  );

  useEffect(() => {
    if (!isInCall) {
      setElapsedSeconds(0);
      setIsChatOpen(false);
      resetPosition();
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isInCall, resetPosition]);

  if (!isInCall) return null;

  const peerName = formatDisplayName(
    peerConnectionRoom?.display_name ?? "Participant"
  );

  const handleToggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen().catch(() => undefined);
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => undefined);
      setIsFullscreen(false);
    }
  };

  const handleToggleRecordCall = async () => {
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
        mimeType: "video/webm",
      });
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        displayStream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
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

      recorder.start(1000);
      setIsRecordingCall(true);
    } catch {
      toast.error("Screen recording cancelled or not supported");
    }
  };

  const handleSubmitCallChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    sendInCallChatMessage(chatDraft);
    setChatDraft("");
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-zinc-950 text-white p-3 sm:p-5 select-none"
    >
      {/* Top Call Bar */}
      <header className="flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-2.5">
          <Badge className="bg-zinc-800/90 text-zinc-100 border-white/10 px-3 py-1 font-mono text-xs">
            {isConnectingCall ? "Ringing..." : formatDurationClock(elapsedSeconds)}
          </Badge>
          {isRecordingCall && (
            <Badge variant="destructive" className="animate-pulse gap-1">
              <CircleDotIcon className="size-3" />
              REC
            </Badge>
          )}
        </div>

        <Tabs
          value={layout}
          onValueChange={(val) => {
            setLayout(val as "grid" | "pip");
            resetPosition();
          }}
        >
          <TabsList className="bg-zinc-900 border border-white/10 text-zinc-400">
            <TabsTrigger
              value="pip"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs gap-1.5"
            >
              <PictureInPicture2Icon className="size-3.5" />
              Spotlight
            </TabsTrigger>
            <TabsTrigger
              value="grid"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs gap-1.5"
            >
              <LayoutGridIcon className="size-3.5" />
              Split Grid
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-1.5">
          <IconButton
            tooltip={isRecordingCall ? "Stop recording" : "Record call"}
            className="hidden sm:inline-flex bg-zinc-900/90 text-white hover:bg-zinc-800"
            onClick={() => void handleToggleRecordCall()}
          >
            {isRecordingCall ? (
              <SquareIcon className="size-4 fill-red-500 text-red-500" />
            ) : (
              <CircleDotIcon className="size-4" />
            )}
          </IconButton>

          <IconButton
            tooltip={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="bg-zinc-900/90 text-white hover:bg-zinc-800"
            onClick={() => void handleToggleFullscreen()}
          >
            {isFullscreen ? (
              <Minimize2Icon className="size-4" />
            ) : (
              <Maximize2Icon className="size-4" />
            )}
          </IconButton>
        </div>
      </header>

      {/* Main Video Stage */}
      <div className="relative flex-1 my-3 overflow-hidden">
        {layout === "grid" ? (
          <div className="grid h-full w-full grid-rows-2 md:grid-rows-1 md:grid-cols-2 gap-3">
            <VideoStreamTile
              stream={remoteStream}
              label={peerName}
              avatarUrl={peerConnectionRoom?.profile}
              isConnecting={!remoteStream}
              className="size-full"
            />
            <VideoStreamTile
              stream={localStream}
              label="You"
              avatarUrl={user?.profile}
              muted
              mirrored={isFrontCamera}
              videoHidden={isVideoMuted}
              audioMuted={isAudioMuted}
              className="size-full"
            />
          </div>
        ) : (
          <div className="relative size-full">
            <VideoStreamTile
              stream={remoteStream}
              label={peerName}
              avatarUrl={peerConnectionRoom?.profile}
              isConnecting={!remoteStream}
              className="size-full"
            />

            {/* Touch & Mouse Draggable Self PiP */}
            <div
              {...dragHandlers}
              style={{
                transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
              }}
              className={cn(
                "absolute bottom-4 right-4 w-32 sm:w-48 md:w-56 aspect-[3/4] sm:aspect-video touch-none cursor-grab active:cursor-grabbing shadow-2xl rounded-2xl transition-shadow z-20",
                isDragging && "ring-2 ring-primary scale-[1.03]"
              )}
            >
              <VideoStreamTile
                stream={localStream}
                label="You"
                avatarUrl={user?.profile}
                muted
                mirrored={isFrontCamera}
                videoHidden={isVideoMuted}
                audioMuted={isAudioMuted}
                className="size-full"
              />
            </div>
          </div>
        )}
      </div>

      {/* Floating Bottom Control Dock */}
      <footer className="flex items-center justify-center pb-safe z-20">
        <div className="flex items-center gap-2.5 sm:gap-3.5 rounded-full border border-white/10 bg-zinc-900/90 backdrop-blur-md px-4 py-2.5 shadow-2xl">
          <IconButton
            tooltip={isAudioMuted ? "Unmute microphone" : "Mute microphone"}
            size="icon-lg"
            className={cn(
              isAudioMuted
                ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                : "bg-zinc-800 text-white hover:bg-zinc-700"
            )}
            onClick={toggleMuteAudio}
          >
            {isAudioMuted ? (
              <MicOffIcon className="size-5" />
            ) : (
              <MicIcon className="size-5" />
            )}
          </IconButton>

          <IconButton
            tooltip={isVideoMuted ? "Turn on camera" : "Turn off camera"}
            size="icon-lg"
            className={cn(
              isVideoMuted
                ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                : "bg-zinc-800 text-white hover:bg-zinc-700"
            )}
            onClick={toggleMuteVideo}
          >
            {isVideoMuted ? (
              <VideoOffIcon className="size-5" />
            ) : (
              <VideoIcon className="size-5" />
            )}
          </IconButton>

          <IconButton
            tooltip="Flip camera"
            size="icon-lg"
            className="bg-zinc-800 text-white hover:bg-zinc-700"
            onClick={() => void flipCamera()}
          >
            <RefreshCwIcon className="size-5" />
          </IconButton>

          <div className="relative">
            <IconButton
              tooltip="In-call chat"
              size="icon-lg"
              className="bg-zinc-800 text-white hover:bg-zinc-700"
              onClick={() => setIsChatOpen(true)}
            >
              <MessageSquareIcon className="size-5" />
            </IconButton>
            {callMessages.length > 0 && !isChatOpen && (
              <span className="pointer-events-none absolute top-1 right-1 size-2.5 rounded-full bg-primary" />
            )}
          </div>

          <Button
            type="button"
            variant="destructive"
            size="icon-lg"
            onClick={() => endActiveCall(true)}
            aria-label="End call"
            className="rounded-full px-6 w-auto gap-2"
          >
            <PhoneOffIcon className="size-5" />
            <span className="hidden sm:inline text-sm font-semibold">End</span>
          </Button>
        </div>
      </footer>

      {/* In-Call DataChannel Chat Sheet */}
      <Sheet open={isChatOpen} onOpenChange={setIsChatOpen}>
        <SheetContent side="right" className="p-0 flex flex-col w-full sm:max-w-sm">
          <SheetHeader className="px-4 py-4">
            <SheetTitle>In-Call Messages</SheetTitle>
            <SheetDescription>
              Messages sent over peer-to-peer WebRTC DataChannel vanish when the
              call ends.
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 p-4">
            {callMessages.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground py-12">
                No messages in this call yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {callMessages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      "flex",
                      m.sender === "local" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[82%] rounded-2xl px-3 py-2 text-sm",
                        m.sender === "local"
                          ? "bg-primary text-primary-foreground rounded-br-xs"
                          : "bg-muted text-foreground rounded-bl-xs"
                      )}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <form
            onSubmit={handleSubmitCallChat}
            className="flex items-center gap-2 border-t p-3 pb-safe"
          >
            <Input
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder="Send a quick note..."
            />
            <Button type="submit" size="icon" disabled={!chatDraft.trim()}>
              <SendHorizontalIcon className="size-4" />
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
