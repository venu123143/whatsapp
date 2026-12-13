import { MessageSquareIcon, VideoIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import type { ChatConnection } from "@/types/models";

interface ContactInfoHeroProps {
  connection: ChatConnection;
  displayName: string;
  isGroup: boolean;
  onAvatarClick: () => void;
  onMessage: () => void;
  onVideoCall: () => void;
}

export function ContactInfoHero({
  connection,
  displayName,
  isGroup,
  onAvatarClick,
  onMessage,
  onVideoCall,
}: ContactInfoHeroProps) {
  const memberCount = connection.users?.length ?? 0;

  return (
    <div className="p-6 flex flex-col items-center text-center gap-3">
      <UserAvatar
        src={connection.profile}
        name={displayName}
        size="2xl"
        isGroup={isGroup}
        isOnline={!isGroup && Boolean(connection.online_status)}
        onClick={onAvatarClick}
      />
      <div>
        <h2 className="font-display text-xl font-bold text-foreground">{displayName}</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          {isGroup ? `Group · ${memberCount} members` : "End-to-end session protected"}
        </p>
      </div>

      {!isGroup && (
        <div className="flex items-center gap-2 pt-2">
          <Button size="sm" variant="outline" className="rounded-full" onClick={onMessage}>
            <MessageSquareIcon className="size-4 text-primary" />
            Message
          </Button>
          <Button size="sm" className="rounded-full" onClick={onVideoCall}>
            <VideoIcon className="size-4" />
            Video Call
          </Button>
        </div>
      )}
    </div>
  );
}
