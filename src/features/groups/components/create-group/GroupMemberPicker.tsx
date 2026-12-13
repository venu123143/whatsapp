import { ArrowRightIcon, CheckIcon } from "lucide-react";
import { ListSkeleton } from "@/components/shared/ListSkeleton";
import { SearchInput } from "@/components/shared/SearchInput";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SheetFooter } from "@/components/ui/sheet";
import { ContactListItem } from "@/features/contacts/components/ContactListItem";
import { SelectedMemberChips } from "@/features/groups/components/create-group/SelectedMemberChips";
import { GROUP_COPY, GROUPS_CONFIG } from "@/features/groups/constants/groups.constants";
import { cn } from "@/lib/utils/cn";
import { formatDisplayName } from "@/lib/utils/phone";
import type { User } from "@/types/models";

function SelectionIndicator({ checked }: { checked: boolean }) {
  return (
    <div
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
        checked ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"
      )}
    >
      {checked && <CheckIcon className="size-3" />}
    </div>
  );
}

interface GroupMemberPickerProps {
  contacts: User[];
  selectedUsers: User[];
  isSelected: (userId: string) => boolean;
  isLoading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onToggleMember: (user: User) => void;
  onContinue: () => void;
}

export function GroupMemberPicker({
  contacts,
  selectedUsers,
  isSelected,
  isLoading,
  search,
  onSearchChange,
  onToggleMember,
  onContinue,
}: GroupMemberPickerProps) {
  return (
    <>
      <div className="px-4 py-3 border-b space-y-2.5">
        <SelectedMemberChips members={selectedUsers} onRemove={onToggleMember} />
        <SearchInput value={search} onChange={onSearchChange} placeholder="Filter contacts..." />
      </div>

      <ScrollArea className="flex-1">
        {isLoading ? (
          <ListSkeleton rows={GROUPS_CONFIG.MEMBER_SKELETON_ROWS} />
        ) : (
          <div className="divide-y divide-border/30">
            {contacts.map((contact) => {
              const checked = isSelected(contact._id);
              return (
                <ContactListItem
                  key={contact._id}
                  label={formatDisplayName(contact.name, contact.mobile)}
                  subtitle={contact.about || GROUP_COPY.MEMBER_FALLBACK_SUBTITLE}
                  avatarUrl={contact.profile}
                  selected={checked}
                  onClick={() => onToggleMember(contact)}
                  trailing={<SelectionIndicator checked={checked} />}
                />
              );
            })}
          </div>
        )}
      </ScrollArea>

      <SheetFooter>
        <Button type="button" disabled={selectedUsers.length === 0} onClick={onContinue} className="w-full">
          Continue ({selectedUsers.length})
          <ArrowRightIcon className="size-4" />
        </Button>
      </SheetFooter>
    </>
  );
}
