import { useEffect, useMemo, useState } from "react";
import { Loader2Icon, UserPlusIcon, UsersIcon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import { EmptyState } from "@/components/shared/EmptyState";
import { SearchInput } from "@/components/shared/SearchInput";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ChatListSkeleton } from "@/features/chat/components/ChatListSkeleton";
import { useActionStatus } from "@/hooks/useActionStatus";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchDirectoryUsersThunk,
  setActiveRoomId,
} from "@/store/slices/chatSlice";
import { setActiveSheet } from "@/store/slices/uiSlice";
import type { User } from "@/types/models";

export function NewChatSheet() {
  const dispatch = useAppDispatch();
  const { createConnection } = useSockets();

  const activeSheet = useAppSelector((s) => s.ui.activeSheet);
  const directoryUsers = useAppSelector((s) => s.chat.directoryUsers);
  const connections = useAppSelector((s) => s.chat.connections);
  const currentUser = useAppSelector((s) => s.auth.user);

  const isOpen = activeSheet === "new-chat";
  const { isLoading } = useActionStatus(fetchDirectoryUsersThunk);

  const [query, setQuery] = useState("");
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const debouncedQuery = useDebounce(query, 150);

  useEffect(() => {
    if (isOpen && currentUser) {
      void dispatch(fetchDirectoryUsersThunk());
    }
  }, [isOpen, currentUser, dispatch]);

  const groupedUsers = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const filtered = directoryUsers.filter((u) => {
      if (!q) return true;
      return (
        u.name?.toLowerCase().includes(q) ||
        u.mobile?.toLowerCase().includes(q)
      );
    });

    const groups: Record<string, User[]> = {};
    for (const user of filtered) {
      const label = formatDisplayName(user.name, user.mobile);
      const firstChar = label.charAt(0).toUpperCase();
      const bucket = /[A-Z]/.test(firstChar) ? firstChar : "#";
      if (!groups[bucket]) groups[bucket] = [];
      groups[bucket].push(user);
    }

    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [directoryUsers, debouncedQuery]);

  const handlePickUser = async (targetUser: User) => {
    // Check if 1-on-1 room already exists locally
    const existing = connections.find(
      (c) =>
        c.conn_type === "onetoone" &&
        c.users?.some((member) => member._id === targetUser._id)
    );

    if (existing) {
      dispatch(setActiveRoomId(existing.room_id));
      dispatch(setActiveSheet("none"));
      setQuery("");
      return;
    }

    setCreatingId(targetUser._id);
    try {
      const res = await createConnection([targetUser._id], "onetoone");
      if (res.ok) {
        dispatch(setActiveSheet("none"));
        setQuery("");
      }
    } finally {
      setCreatingId(null);
    }
  };

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          dispatch(setActiveSheet("none"));
          setQuery("");
        }
      }}
    >
      <SheetContent side="left" className="p-0 flex flex-col w-full sm:max-w-md">
        <SheetHeader className="px-4 py-4">
          <SheetTitle>Start New Chat</SheetTitle>
          <SheetDescription>
            Select a contact to message or create a group conversation.
          </SheetDescription>
        </SheetHeader>

        <div className="px-4 py-3 border-b space-y-3">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search by name or phone number..."
          />

          <button
            type="button"
            onClick={() => dispatch(setActiveSheet("create-group"))}
            className="flex w-full items-center justify-between rounded-xl border bg-primary/8 hover:bg-primary/14 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <UsersIcon className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">New Group</p>
                <p className="text-xs text-muted-foreground">
                  Collaborate with multiple contacts
                </p>
              </div>
            </div>
            <Badge variant="emerald">{directoryUsers.length}</Badge>
          </button>
        </div>

        <ScrollArea className="flex-1">
          {isLoading && directoryUsers.length === 0 ? (
            <ChatListSkeleton rows={8} />
          ) : groupedUsers.length === 0 ? (
            <EmptyState
              icon={<UserPlusIcon className="size-6" />}
              title="No contacts found"
              description={
                query
                  ? `No contacts matched "${query}".`
                  : "Other registered users will appear here automatically."
              }
            />
          ) : (
            <div className="pb-6">
              {groupedUsers.map(([letter, users]) => (
                <div key={letter}>
                  <div className="sticky top-0 z-10 bg-muted/85 backdrop-blur-xs px-4 py-1.5 text-xs font-bold text-primary">
                    {letter}
                  </div>
                  {users.map((contact) => {
                    const label = formatDisplayName(
                      contact.name,
                      contact.mobile
                    );
                    const isBusy = creatingId === contact._id;
                    return (
                      <button
                        key={contact._id}
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handlePickUser(contact)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/60 transition-colors border-b border-border/30 cursor-pointer disabled:opacity-60"
                      >
                        <UserAvatar
                          src={contact.profile}
                          name={label}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">
                            {label}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {contact.about || "Hey there! I am using WhatsApp."}
                          </p>
                        </div>
                        {isBusy && (
                          <Loader2Icon className="size-4 animate-spin text-primary shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
