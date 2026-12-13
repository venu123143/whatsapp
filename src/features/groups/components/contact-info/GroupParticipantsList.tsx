import { ShieldIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { GROUP_COPY } from "@/features/groups/constants/groups.constants";
import { formatDisplayName, withCountryCode } from "@/lib/utils/phone";
import type { ChatMember } from "@/types/models";

interface GroupParticipantsListProps {
  members: ChatMember[];
  adminIds: string[];
  currentUserId?: string;
  onMemberClick: (member: ChatMember) => void;
}

export function GroupParticipantsList({
  members,
  adminIds,
  currentUserId,
  onMemberClick,
}: GroupParticipantsListProps) {
  const adminSet = new Set(adminIds.map(String));

  return (
    <div className="rounded-2xl border bg-card overflow-hidden">
      <div className="px-4 py-2.5 border-b bg-muted/40 flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">Participants</span>
        <Badge variant="secondary">{members.length}</Badge>
      </div>
      <div className="divide-y divide-border/40">
        {members.map((member) => {
          const isMe = member._id === currentUserId;
          const label = isMe
            ? "You"
            : formatDisplayName(member.display_name || member.name, member.phoneNumber);
          return (
            <button
              key={member._id}
              type="button"
              onClick={() => onMemberClick(member)}
              className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-muted/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar src={member.profile} name={label} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{label}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {withCountryCode(member.phoneNumber) || GROUP_COPY.PARTICIPANT_FALLBACK_SUBTITLE}
                  </p>
                </div>
              </div>
              {adminSet.has(String(member._id)) && (
                <Badge variant="emerald" className="gap-1">
                  <ShieldIcon className="size-3" />
                  Admin
                </Badge>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
