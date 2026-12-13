import { XIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { GROUPS_CONFIG } from "@/features/groups/constants/groups.constants";
import { formatDisplayName } from "@/lib/utils/phone";
import type { User } from "@/types/models";

interface SelectedMemberChipsProps {
  members: User[];
  onRemove: (member: User) => void;
}

export function SelectedMemberChips({ members, onRemove }: SelectedMemberChipsProps) {
  if (members.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto py-0.5">
      {members.map((member) => {
        const label = formatDisplayName(member.name, member.mobile);
        return (
          <Badge key={member._id} variant="secondary" className="gap-1.5 pl-1 pr-2 py-0.5">
            <UserAvatar src={member.profile} name={label} size="xs" />
            <span className="truncate" style={{ maxWidth: GROUPS_CONFIG.MEMBER_CHIP_MAX_WIDTH_PX }}>
              {label}
            </span>
            <button
              type="button"
              aria-label={`Remove ${label}`}
              onClick={() => onRemove(member)}
              className="hover:text-destructive cursor-pointer"
            >
              <XIcon className="size-3" />
            </button>
          </Badge>
        );
      })}
    </div>
  );
}
