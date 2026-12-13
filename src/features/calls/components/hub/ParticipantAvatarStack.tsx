import { UserAvatar } from "@/components/shared/UserAvatar";
import { CALLS_CONFIG } from "@/features/calls/constants/calls.constants";
import { formatDisplayName } from "@/lib/utils/phone";
import type { CallParticipant } from "@/types/models";

export function ParticipantAvatarStack({
  users,
}: {
  users: CallParticipant[];
}) {
  if (!users || users.length === 0) return null;
  const visible = users.slice(0, CALLS_CONFIG.MAX_VISIBLE_AVATARS);
  const overflow = users.length - visible.length;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((u) => (
        <UserAvatar
          key={u._id}
          src={u.profile}
          name={formatDisplayName(u.name, u.mobile)}
          size="xs"
          className="ring-2 ring-card rounded-full"
        />
      ))}
      {overflow > 0 && (
        <span className="flex size-6 items-center justify-center rounded-full bg-muted text-[10px] font-bold ring-2 ring-card">
          +{overflow}
        </span>
      )}
    </div>
  );
}
