import type { FormEvent } from "react";
import { CheckIcon, Loader2Icon, UsersIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SheetFooter } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { GroupAvatarPicker } from "@/features/groups/components/create-group/GroupAvatarPicker";
import { GROUP_FORM_LIMITS } from "@/features/groups/constants/groups.constants";
import { formatDisplayName } from "@/lib/utils/phone";
import type { User } from "@/types/models";

interface GroupDetailsFormProps {
  groupName: string;
  onGroupNameChange: (value: string) => void;
  groupAbout: string;
  onGroupAboutChange: (value: string) => void;
  avatarPreview: string | null;
  onPickAvatar: (file: File) => void | Promise<void>;
  members: User[];
  isCreating: boolean;
  canSubmit: boolean;
  onSubmit: (event: FormEvent) => void;
}

export function GroupDetailsForm({
  groupName,
  onGroupNameChange,
  groupAbout,
  onGroupAboutChange,
  avatarPreview,
  onPickAvatar,
  members,
  isCreating,
  canSubmit,
  onSubmit,
}: GroupDetailsFormProps) {
  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col justify-between overflow-y-auto">
      <div className="space-y-6 p-6">
        <GroupAvatarPicker previewUrl={avatarPreview} onPick={onPickAvatar} />

        <div className="space-y-2">
          <Label htmlFor="group-name-input">Group Subject *</Label>
          <Input
            id="group-name-input"
            value={groupName}
            onChange={(e) => onGroupNameChange(e.target.value)}
            placeholder="e.g. Product Engineering Team"
            maxLength={GROUP_FORM_LIMITS.NAME_MAX_LENGTH}
            autoFocus
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="group-about-input">Description (Optional)</Label>
          <Textarea
            id="group-about-input"
            value={groupAbout}
            onChange={(e) => onGroupAboutChange(e.target.value)}
            placeholder="Add a short purpose or topic for the group..."
            rows={GROUP_FORM_LIMITS.ABOUT_ROWS}
            maxLength={GROUP_FORM_LIMITS.ABOUT_MAX_LENGTH}
          />
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
            <UsersIcon className="size-3.5" />
            Participants ({members.length})
          </Label>
          <div className="flex flex-wrap gap-1.5">
            {members.map((u) => (
              <Badge key={u._id} variant="outline">
                {formatDisplayName(u.name, u.mobile)}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <SheetFooter>
        <Button type="submit" disabled={!canSubmit} className="w-full">
          {isCreating ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              Creating Group...
            </>
          ) : (
            <>
              <CheckIcon className="size-4" />
              Create Group
            </>
          )}
        </Button>
      </SheetFooter>
    </form>
  );
}
