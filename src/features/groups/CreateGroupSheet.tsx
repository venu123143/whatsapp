import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CameraIcon,
  CheckIcon,
  Loader2Icon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { SearchInput } from "@/components/shared/SearchInput";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { ChatListSkeleton } from "@/features/chat/components/ChatListSkeleton";
import { useActionStatus } from "@/hooks/useActionStatus";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils/cn";
import { compressImageToDataUrl } from "@/lib/utils/file";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchDirectoryUsersThunk } from "@/store/slices/chatSlice";
import { setActiveSheet } from "@/store/slices/uiSlice";
import type { User } from "@/types/models";

export function CreateGroupSheet() {
  const dispatch = useAppDispatch();
  const { createConnection } = useSockets();

  const activeSheet = useAppSelector((s) => s.ui.activeSheet);
  const directoryUsers = useAppSelector((s) => s.chat.directoryUsers);
  const currentUser = useAppSelector((s) => s.auth.user);

  const isOpen = activeSheet === "create-group";
  const { isLoading: isUsersLoading } = useActionStatus(
    fetchDirectoryUsersThunk
  );

  const [step, setStep] = useState<"members" | "details">("members");
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupAbout, setGroupAbout] = useState("");
  const [groupAvatarPreview, setGroupAvatarPreview] = useState<string | null>(
    null
  );
  const [isCreating, setIsCreating] = useState(false);

  const debouncedSearch = useDebounce(search, 150);

  useEffect(() => {
    if (isOpen && currentUser && directoryUsers.length === 0) {
      void dispatch(fetchDirectoryUsersThunk());
    }
  }, [isOpen, currentUser, directoryUsers.length, dispatch]);

  const resetAll = () => {
    setStep("members");
    setSelectedUsers([]);
    setSearch("");
    setGroupName("");
    setGroupAbout("");
    setGroupAvatarPreview(null);
    setIsCreating(false);
  };

  const filteredContacts = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return directoryUsers;
    return directoryUsers.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.mobile?.toLowerCase().includes(q)
    );
  }, [directoryUsers, debouncedSearch]);

  const toggleMember = (contact: User) => {
    setSelectedUsers((prev) =>
      prev.some((u) => u._id === contact._id)
        ? prev.filter((u) => u._id !== contact._id)
        : [...prev, contact]
    );
  };

  const handleGroupAvatarChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 512, 0.85);
    setGroupAvatarPreview(dataUrl);
  };

  const handleSubmitGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      toast.error("Group name is required");
      return;
    }
    if (selectedUsers.length === 0) {
      toast.error("Select at least one group member");
      return;
    }

    setIsCreating(true);
    try {
      const memberIds = selectedUsers.map((u) => u._id);
      const res = await createConnection(memberIds, "group", {
        conn_name: groupName.trim(),
        about: groupAbout.trim() || undefined,
        profile: groupAvatarPreview || undefined,
      });
      if (res.ok) {
        resetAll();
        dispatch(setActiveSheet("none"));
      }
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          resetAll();
          dispatch(setActiveSheet("none"));
        }
      }}
    >
      <SheetContent side="left" className="p-0 flex flex-col w-full sm:max-w-md">
        <SheetHeader className="px-4 py-4">
          <div className="flex items-center gap-2">
            {step === "details" && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setStep("members")}
              >
                <ArrowLeftIcon className="size-4" />
              </Button>
            )}
            <div>
              <SheetTitle>
                {step === "members" ? "Add Group Members" : "Group Details"}
              </SheetTitle>
              <SheetDescription>
                {step === "members"
                  ? `Selected ${selectedUsers.length} participant${
                      selectedUsers.length === 1 ? "" : "s"
                    }`
                  : "Set a group name, photo, and optional description."}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {step === "members" ? (
          <>
            <div className="px-4 py-3 border-b space-y-2.5">
              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto py-0.5">
                  {selectedUsers.map((member) => {
                    const label = formatDisplayName(member.name, member.mobile);
                    return (
                      <Badge
                        key={member._id}
                        variant="secondary"
                        className="gap-1.5 pl-1 pr-2 py-0.5"
                      >
                        <UserAvatar
                          src={member.profile}
                          name={label}
                          size="xs"
                        />
                        <span className="max-w-[100px] truncate">{label}</span>
                        <button
                          type="button"
                          onClick={() => toggleMember(member)}
                          className="hover:text-destructive cursor-pointer"
                        >
                          <XIcon className="size-3" />
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              )}

              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Filter contacts..."
              />
            </div>

            <ScrollArea className="flex-1">
              {isUsersLoading && directoryUsers.length === 0 ? (
                <ChatListSkeleton rows={7} />
              ) : (
                <div className="divide-y divide-border/30">
                  {filteredContacts.map((contact) => {
                    const isSelected = selectedUsers.some(
                      (u) => u._id === contact._id
                    );
                    const label = formatDisplayName(
                      contact.name,
                      contact.mobile
                    );
                    return (
                      <button
                        key={contact._id}
                        type="button"
                        onClick={() => toggleMember(contact)}
                        className={cn(
                          "flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer",
                          isSelected ? "bg-primary/10" : "hover:bg-muted/60"
                        )}
                      >
                        <UserAvatar
                          src={contact.profile}
                          name={label}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{label}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {contact.about || "Available"}
                          </p>
                        </div>
                        <div
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/40"
                          )}
                        >
                          {isSelected && <CheckIcon className="size-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </ScrollArea>

            <SheetFooter>
              <Button
                type="button"
                disabled={selectedUsers.length === 0}
                onClick={() => setStep("details")}
                className="w-full"
              >
                Continue ({selectedUsers.length})
                <ArrowRightIcon className="size-4" />
              </Button>
            </SheetFooter>
          </>
        ) : (
          <form
            onSubmit={(e) => void handleSubmitGroup(e)}
            className="flex flex-1 flex-col justify-between overflow-y-auto"
          >
            <div className="space-y-6 p-6">
              {/* Group Icon Picker */}
              <div className="flex flex-col items-center gap-2">
                <label
                  htmlFor="group-icon-upload"
                  className="group relative flex size-28 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-primary/50 bg-muted/60 hover:border-primary transition-colors"
                >
                  {groupAvatarPreview ? (
                    <img
                      src={groupAvatarPreview}
                      alt="Group preview"
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-muted-foreground group-hover:text-primary transition-colors">
                      <CameraIcon className="size-6" />
                      <span className="text-[11px] font-medium">Group Icon</span>
                    </div>
                  )}
                  <input
                    id="group-icon-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleGroupAvatarChange(e)}
                  />
                </label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="group-name-input">Group Subject *</Label>
                <Input
                  id="group-name-input"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Product Engineering Team"
                  maxLength={60}
                  autoFocus
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="group-about-input">
                  Description (Optional)
                </Label>
                <Textarea
                  id="group-about-input"
                  value={groupAbout}
                  onChange={(e) => setGroupAbout(e.target.value)}
                  placeholder="Add a short purpose or topic for the group..."
                  rows={3}
                  maxLength={200}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <UsersIcon className="size-3.5" />
                  Participants ({selectedUsers.length})
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {selectedUsers.map((u) => (
                    <Badge key={u._id} variant="outline">
                      {formatDisplayName(u.name, u.mobile)}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <SheetFooter>
              <Button
                type="submit"
                disabled={isCreating || !groupName.trim()}
                className="w-full"
              >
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
        )}
      </SheetContent>
    </Sheet>
  );
}
