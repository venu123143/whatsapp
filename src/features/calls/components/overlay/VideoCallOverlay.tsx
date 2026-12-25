import { useEffect, useState } from "react";
import { useCallSession } from "@/app/providers/CallSessionProvider";
import { CallControlsBar } from "@/features/calls/components/overlay/CallControlsBar";
import { CallOverlayHeader } from "@/features/calls/components/overlay/CallOverlayHeader";
import { CallStage } from "@/features/calls/components/overlay/CallStage";
import { InCallChatSheet } from "@/features/calls/components/overlay/InCallChatSheet";
import {
  CALL_LAYOUTS,
  CALLS_CONFIG,
  type CallLayout,
} from "@/features/calls/constants/calls.constants";
import { useCallScreenRecorder } from "@/features/calls/hooks/useCallScreenRecorder";
import { useElapsedSeconds } from "@/hooks/useElapsedSeconds";
import { useFullscreen } from "@/hooks/useFullscreen";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppSelector } from "@/store";
import {
  selectActiveCallConnection,
  selectCurrentUser,
  selectIsConnectingCall,
  selectIsInCall,
} from "@/store/selectors";

export function VideoCallOverlay() {
  const {
    localStream,
    remoteStream,
    isFrontCamera,
    isAudioMuted,
    isVideoMuted,
    remoteAudioMuted,
    remoteVideoMuted,
    callMessages,
    endActiveCall,
    toggleMuteAudio,
    toggleMuteVideo,
    flipCamera,
    sendInCallChatMessage,
  } = useCallSession();

  const isInCall = useAppSelector(selectIsInCall);
  const isConnectingCall = useAppSelector(selectIsConnectingCall);
  const peerConnection = useAppSelector(selectActiveCallConnection);
  const user = useAppSelector(selectCurrentUser);

  const [layout, setLayout] = useState<CallLayout>(CALL_LAYOUTS.SPOTLIGHT);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const elapsedSeconds = useElapsedSeconds(isInCall);
  const { isRecordingCall, toggleRecordCall } = useCallScreenRecorder();
  const { targetRef, isFullscreen, toggleFullscreen } = useFullscreen<HTMLDivElement>();

  useEffect(() => {
    if (!isInCall) setIsChatOpen(false);
  }, [isInCall]);

  if (!isInCall) return null;

  return (
    <div
      ref={targetRef}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-zinc-950 text-white p-3 sm:p-5 select-none"
    >
      <CallOverlayHeader
        isConnecting={isConnectingCall}
        elapsedSeconds={elapsedSeconds}
        layout={layout}
        onLayoutChange={setLayout}
        isRecording={isRecordingCall}
        onToggleRecording={() => void toggleRecordCall()}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => void toggleFullscreen()}
      />

      <CallStage
        key={layout}
        layout={layout}
        remote={{
          stream: remoteStream,
          label: formatDisplayName(peerConnection?.display_name ?? CALLS_CONFIG.DEFAULT_PEER_LABEL),
          avatarUrl: peerConnection?.profile,
          videoHidden: remoteVideoMuted,
          audioMuted: remoteAudioMuted,
        }}
        local={{
          stream: localStream,
          label: "You",
          avatarUrl: user?.profile,
          mirrored: isFrontCamera,
          videoHidden: isVideoMuted,
          audioMuted: isAudioMuted,
        }}
      />

      <CallControlsBar
        isAudioMuted={isAudioMuted}
        isVideoMuted={isVideoMuted}
        hasUnreadChat={callMessages.length > 0 && !isChatOpen}
        onToggleAudio={toggleMuteAudio}
        onToggleVideo={toggleMuteVideo}
        onFlipCamera={() => void flipCamera()}
        onOpenChat={() => setIsChatOpen(true)}
        onEndCall={() => endActiveCall(true)}
      />

      <InCallChatSheet
        open={isChatOpen}
        onOpenChange={setIsChatOpen}
        messages={callMessages}
        onSendMessage={sendInCallChatMessage}
      />
    </div>
  );
}
