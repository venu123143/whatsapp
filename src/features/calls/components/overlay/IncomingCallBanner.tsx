import { PhoneIcon, PhoneOffIcon, VideoIcon } from "lucide-react";
import { useCallSession } from "@/app/providers/CallSessionProvider";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppSelector } from "@/store";
import { selectIncomingCall, selectIsInCall } from "@/store/selectors";

export function IncomingCallBanner() {
  const {
    incomingCallerConnection,
    acceptIncomingCall,
    rejectIncomingCall,
  } = useCallSession();
  const incomingCall = useAppSelector(selectIncomingCall);
  const isInCall = useAppSelector(selectIsInCall);

  if (!incomingCall.active || isInCall) return null;

  const isAudioCall = incomingCall.callType === "audio_call";
  const callerName = formatDisplayName(
    incomingCallerConnection?.display_name ||
      incomingCall.callerName ||
      "Incoming Caller"
  );
  const callerAvatar =
    incomingCallerConnection?.profile || incomingCall.callerProfile;

  return (
    <div className="fixed top-4 inset-x-4 sm:left-auto sm:right-6 sm:w-96 z-50 animate-in slide-in-from-top-4 fade-in-0 duration-200">
      <Card className="flex flex-row items-center justify-between gap-3 border-primary/40 bg-card/95 backdrop-blur-md p-3.5 shadow-2xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative">
            <span className="absolute -inset-1 rounded-full bg-primary/30 animate-ping" />
            <UserAvatar
              src={callerAvatar}
              name={callerName}
              size="lg"
              ring
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">
              {callerName}
            </p>
            <p className="flex items-center gap-1 text-xs text-primary font-medium">
              {isAudioCall ? (
                <PhoneIcon className="size-3.5" />
              ) : (
                <VideoIcon className="size-3.5" />
              )}
              {isAudioCall ? "Incoming voice call..." : "Incoming video call..."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            size="icon"
            variant="destructive"
            onClick={rejectIncomingCall}
            aria-label="Decline call"
            className="rounded-full shadow-md"
          >
            <PhoneOffIcon className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            onClick={() => void acceptIncomingCall()}
            aria-label="Accept call"
            className="rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-md"
          >
            <PhoneIcon className="size-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
}
