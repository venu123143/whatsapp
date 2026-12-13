import { useMemo, useState } from "react";
import {
  EraserIcon,
  ImageIcon,
  MessageSquareIcon,
  ShieldIcon,
  Trash2Icon,
  VideoIcon,
} from "lucide-react";
import { useCallSession } from "@/app/providers/CallSessionProvider";
import { useSockets } from "@/app/providers/SocketProvider";
import { ConfirmAlertDialog } from "@/components/shared/ConfirmAlertDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatMessageTime } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  clearRoomMessagesLocal,
  setActiveRoomId,
} from "@/store/slices/chatSlice";
import { openLightbox, setActiveSheet } from "@/store/slices/uiSlice";
import type { ChatMember } from "@/types/models";

export function ContactInfoSheet() {
  const dispatch = useAppDispatch();
  const { startPeerVideoCall } = useCallSession();
  const { createConnection } = useSockets();

  const activeSheet = useAppSelector((s) => s.ui.activeSheet);
  const { connections, activeRoomId } = useAppSelector((s) => s.chat);
  const currentUser = useAppSelector((s) => s.auth.user);

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const connection = useMemo(
    () => connections.find((c) => c.room_id === activeRoomId) ?? null,
    [connections, activeRoomId]
  );

  const isOpen = activeSheet === "contact-info" && Boolean(connection);

  const sharedImages = useMemo(
    () =>
      (connection?.messages ?? [])
        .filter((m) => m.msgType === "image" && Boolean(m.file))
        .map((m) => ({
          url: m.file as string,
          caption: formatMessageTime(m.date),
          timestamp: m.date,
        })),
    [connection?.messages]
  );

  if (!connection) return null;

  const isGroup = connection.conn_type === "group";
  const displayName = formatDisplayName(connection.display_name);

  const handleMemberClick = async (member: ChatMember) => {
    if (member._id === currentUser?._id) {
      dispatch(setActiveSheet("profile"));
      return;
    }

    // Properly locate existing 1-on-1 connection by member._id (fixing legacy boolean[] bug!)
    const existingDirect = connections.find(
      (c) =>
        c.conn_type === "onetoone" &&
        c.users?.some((u) => u._id === member._id)
    );

    if (existingDirect) {
      dispatch(setActiveRoomId(existingDirect.room_id));
      dispatch(setActiveSheet("none"));
      return;
    }

    const res = await createConnection([member._id], "onetoone");
    if (res.ok) {
      dispatch(setActiveSheet("none"));
    }
  };

  return (
    <>
      <Sheet
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) dispatch(setActiveSheet("none"));
        }}
      >
        <SheetContent
          side="right"
          className="p-0 flex flex-col w-full sm:max-w-md"
        >
          <SheetHeader className="px-4 py-4">
            <SheetTitle>{isGroup ? "Group Info" : "Contact Info"}</SheetTitle>
            <SheetDescription>
              {isGroup
                ? `${connection.users?.length ?? 0} participants`
                : connection.online_status
                ? "Currently online"
                : "Direct conversation details"}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1">
            <div className="p-6 flex flex-col items-center text-center gap-3">
              <UserAvatar
                src={connection.profile}
                name={displayName}
                size="2xl"
                isGroup={isGroup}
                isOnline={!isGroup && Boolean(connection.online_status)}
                onClick={() => {
                  if (connection.profile) {
                    dispatch(
                      openLightbox({
                        items: [{ url: connection.profile, caption: displayName }],
                        initialIndex: 0,
                      })
                    );
                  }
                }}
              />
              <div>
                <h2 className="font-display text-xl font-bold text-foreground">
                  {displayName}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isGroup
                    ? `Group · ${connection.users?.length ?? 0} members`
                    : "End-to-end session protected"}
                </p>
              </div>

              {!isGroup && (
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => dispatch(setActiveSheet("none"))}
                  >
                    <MessageSquareIcon className="size-4 text-primary" />
                    Message
                  </Button>
                  <Button
                    size="sm"
                    className="rounded-full"
                    onClick={() => {
                      dispatch(setActiveSheet("none"));
                      void startPeerVideoCall(connection);
                    }}
                  >
                    <VideoIcon className="size-4" />
                    Video Call
                  </Button>
                </div>
              )}
            </div>

            <Separator />

            <div className="p-4">
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="media">
                    Media ({sharedImages.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="mt-4 space-y-4">
                  {/* About / Description */}
                  <div className="rounded-2xl border bg-card p-4 space-y-1">
                    <p className="text-xs font-semibold text-primary">
                      {isGroup ? "Group Description" : "About"}
                    </p>
                    <p className="text-sm text-foreground">
                      {connection.about ||
                        (isGroup
                          ? "No group description added yet."
                          : "Hey there! I am using WhatsApp.")}
                    </p>
                  </div>

                  {/* Group Members */}
                  {isGroup && (
                    <div className="rounded-2xl border bg-card overflow-hidden">
                      <div className="px-4 py-2.5 border-b bg-muted/40 flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground">
                          Participants
                        </span>
                        <Badge variant="secondary">
                          {connection.users?.length ?? 0}
                        </Badge>
                      </div>
                      <div className="divide-y divide-border/40">
                        {(connection.users ?? []).map((member) => {
                          const isAdmin = connection.admins?.some(
                            (adminId) => String(adminId) === String(member._id)
                          );
                          const isMe = member._id === currentUser?._id;
                          const label = isMe
                            ? "You"
                            : formatDisplayName(
                                member.display_name || member.name,
                                member.phoneNumber
                              );
                          return (
                            <button
                              key={member._id}
                              type="button"
                              onClick={() => void handleMemberClick(member)}
                              className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-muted/60 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <UserAvatar
                                  src={member.profile}
                                  name={label}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium">
                                    {label}
                                  </p>
                                  <p className="truncate text-xs text-muted-foreground">
                                    {member.phoneNumber
                                      ? `+91 ${member.phoneNumber}`
                                      : "Member"}
                                  </p>
                                </div>
                              </div>
                              {isAdmin && (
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
                  )}

                  {/* Danger / Utility Actions */}
                  <div className="rounded-2xl border bg-card p-2 space-y-1">
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setConfirmClearOpen(true)}
                    >
                      <EraserIcon className="size-4" />
                      Clear Messages in View
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => {
                        dispatch(setActiveSheet("none"));
                        dispatch(setActiveRoomId(null));
                      }}
                    >
                      <Trash2Icon className="size-4" />
                      Close Conversation
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="media" className="mt-4">
                  {sharedImages.length === 0 ? (
                    <EmptyState
                      icon={<ImageIcon className="size-6" />}
                      title="No shared photos yet"
                      description="Photos shared in this conversation will appear here."
                    />
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {sharedImages.map((img, index) => (
                        <button
                          key={`${img.url}-${index}`}
                          type="button"
                          onClick={() =>
                            dispatch(
                              openLightbox({
                                items: sharedImages,
                                initialIndex: index,
                              })
                            )
                          }
                          className="aspect-square overflow-hidden rounded-xl border bg-muted hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <img
                            src={img.url}
                            alt={`Shared ${index + 1}`}
                            loading="lazy"
                            className="size-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <ConfirmAlertDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Clear chat messages from view?"
        description="This clears the currently loaded messages from your screen."
        confirmLabel="Clear View"
        variant="destructive"
        onConfirm={() => {
          dispatch(clearRoomMessagesLocal(connection.room_id));
          setConfirmClearOpen(false);
        }}
      />
    </>
  );
}
