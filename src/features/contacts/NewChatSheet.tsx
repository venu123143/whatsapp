import { useState } from "react";
import { UserPlusIcon } from "lucide-react";
import { AppSideSheet } from "@/components/shared/AppSideSheet";
import { EmptyState } from "@/components/shared/EmptyState";
import { ListSkeleton } from "@/components/shared/ListSkeleton";
import { SearchInput } from "@/components/shared/SearchInput";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlphabeticalContactList,
  NewGroupShortcut,
} from "@/features/contacts/components";
import {
  CONTACTS_CONFIG,
  CONTACTS_COPY,
} from "@/features/contacts/constants/contacts.constants";
import { useDirectoryUsers } from "@/features/contacts/hooks/useDirectoryUsers";
import { useOpenDirectChat } from "@/features/contacts/hooks/useOpenDirectChat";
import { useSideSheet } from "@/hooks/useSideSheet";
import type { User } from "@/types/models";

export function NewChatSheet() {
  const { isOpen, close, switchTo } = useSideSheet("new-chat");
  const openDirectChat = useOpenDirectChat();

  const [query, setQuery] = useState("");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const { users, filteredUsers, isInitialLoading } = useDirectoryUsers({ enabled: isOpen, query });

  const handleClose = () => {
    setQuery("");
    close();
  };

  const handleSelectUser = async (user: User) => {
    setBusyUserId(user._id);
    try {
      if (await openDirectChat(user._id)) handleClose();
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <AppSideSheet
      open={isOpen}
      onClose={handleClose}
      title="Start New Chat"
      description="Select a contact to message or create a group conversation."
    >
      <div className="px-4 py-3 border-b space-y-3">
        <SearchInput value={query} onChange={setQuery} placeholder={CONTACTS_COPY.SEARCH_PLACEHOLDER} />
        <NewGroupShortcut contactCount={users.length} onClick={() => switchTo("create-group")} />
      </div>

      <ScrollArea className="flex-1">
        {isInitialLoading ? (
          <ListSkeleton rows={CONTACTS_CONFIG.SKELETON_ROWS} />
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            icon={<UserPlusIcon className="size-6" />}
            title={CONTACTS_COPY.EMPTY_TITLE}
            description={query ? CONTACTS_COPY.noMatchesFor(query) : CONTACTS_COPY.EMPTY_DESCRIPTION}
          />
        ) : (
          <AlphabeticalContactList
            users={filteredUsers}
            busyUserId={busyUserId}
            onSelect={(user) => void handleSelectUser(user)}
          />
        )}
      </ScrollArea>
    </AppSideSheet>
  );
}
