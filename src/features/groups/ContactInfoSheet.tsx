import { useMemo, useState } from "react";
import { useCallSession } from "@/app/providers/CallSessionProvider";
import { AppSideSheet } from "@/components/shared/AppSideSheet";
import { ConfirmAlertDialog } from "@/components/shared/ConfirmAlertDialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRoomMessagesQuery } from "@/features/chat/hooks/useRoomMessagesQuery";
import { clearCachedRoomMessages } from "@/features/chat/utils/chatMessageCache";
import { useOpenDirectChat } from "@/features/contacts/hooks/useOpenDirectChat";
import {
  ContactInfoHero,
  ConversationActionsCard,
  GroupParticipantsList,
  InfoAboutCard,
  SharedMediaGrid,
} from "@/features/groups/components/contact-info";
import { useSideSheet } from "@/hooks/useSideSheet";
import { formatMessageTime } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveConnection,
  selectCurrentUser,
} from "@/store/selectors";
import { clearRoomMessagesLocal, setActiveRoomId } from "@/store/slices/chatSlice";
import { openLightbox } from "@/store/slices/uiSlice";
import type { ChatMember } from "@/types/models";

export function ContactInfoSheet() {
  const dispatch = useAppDispatch();
  const { startPeerVideoCall } = useCallSession();
  const openDirectChat = useOpenDirectChat();
  const { isOpen: isSheetActive, close, switchTo } = useSideSheet("contact-info");

  const connection = useAppSelector(selectActiveConnection);
  const currentUser = useAppSelector(selectCurrentUser);
  const { imageItems } = useRoomMessagesQuery(connection?.room_id ?? null);

  const sharedImages = useMemo(
    () =>
      imageItems.map((item) => ({
        ...item,
        caption: formatMessageTime(item.timestamp),
      })),
    [imageItems]
  );

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  if (!connection) return null;

  const isGroup = connection.conn_type === "group";
  const displayName = formatDisplayName(connection.display_name);
  const memberCount = connection.users?.length ?? 0;

  const handleMemberClick = async (member: ChatMember) => {
    if (member._id === currentUser?._id) {
      switchTo("profile");
      return;
    }
    if (await openDirectChat(member._id)) close();
  };

  const handleAvatarClick = () => {
    if (!connection.profile) return;
    dispatch(openLightbox({ items: [{ url: connection.profile, caption: displayName }] }));
  };

  return (
    <>
      <AppSideSheet
        side="right"
        open={isSheetActive}
        onClose={close}
        title={isGroup ? "Group Info" : "Contact Info"}
        description={
          isGroup
            ? `${memberCount} participants`
            : connection.online_status
              ? "Currently online"
              : "Direct conversation details"
        }
      >
        <ScrollArea className="flex-1">
          <ContactInfoHero
            connection={connection}
            displayName={displayName}
            isGroup={isGroup}
            onAvatarClick={handleAvatarClick}
            onMessage={close}
            onVideoCall={() => {
              close();
              void startPeerVideoCall(connection);
            }}
          />

          <Separator />

          <div className="p-4">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="media">Media ({sharedImages.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="mt-4 space-y-4">
                <InfoAboutCard about={connection.about} isGroup={isGroup} />
                {isGroup && (
                  <GroupParticipantsList
                    members={connection.users ?? []}
                    adminIds={connection.admins ?? []}
                    currentUserId={currentUser?._id}
                    onMemberClick={(member) => void handleMemberClick(member)}
                  />
                )}
                <ConversationActionsCard
                  onClearMessages={() => setConfirmClearOpen(true)}
                  onCloseConversation={() => {
                    close();
                    dispatch(setActiveRoomId(null));
                  }}
                />
              </TabsContent>

              <TabsContent value="media" className="mt-4">
                <SharedMediaGrid
                  items={sharedImages}
                  onOpen={(index) => dispatch(openLightbox({ items: sharedImages, initialIndex: index }))}
                />
              </TabsContent>
            </Tabs>
          </div>
        </ScrollArea>
      </AppSideSheet>

      <ConfirmAlertDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Clear chat messages from view?"
        description="This clears the currently loaded messages from your screen."
        confirmLabel="Clear View"
        variant="destructive"
        onConfirm={() => {
          clearCachedRoomMessages(connection.room_id);
          dispatch(clearRoomMessagesLocal(connection.room_id));
          setConfirmClearOpen(false);
        }}
      />
    </>
  );
}
