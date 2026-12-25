import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2Icon, MicIcon, SendHorizontalIcon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import { IconButton } from "@/components/shared/IconButton";
import {
  MediaPreviewStrip,
  type PendingAttachmentItem,
} from "@/components/shared/MediaPreviewStrip";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AttachmentMenuPopover } from "@/features/chat/components/composer/AttachmentMenuPopover";
import { EmojiPickerPopover } from "@/features/chat/components/composer/EmojiPickerPopover";
import { ReplyPreviewBanner } from "@/features/chat/components/composer/ReplyPreviewBanner";
import { VoiceRecorderBar } from "@/features/chat/components/composer/VoiceRecorderBar";
import { useMessageAttachments } from "@/features/chat/hooks/useMessageAttachments";
import { createOptimisticChatMessage } from "@/features/chat/utils/messageFactory";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectCurrentUser,
  selectIsVoiceRecording,
  selectReplyingTo,
} from "@/store/selectors";
import { setReplyingTo } from "@/store/slices/chatSlice";
import {
  openCameraDialog,
  openLightbox,
  setVoiceRecording,
} from "@/store/slices/uiSlice";
import type { ChatConnection } from "@/types/models";

const TYPING_STOP_DELAY_MS = 1_500;

export function MessageComposer({
  connection,
}: {
  connection: ChatConnection;
}) {
  const dispatch = useAppDispatch();
  const { sendChatMessage, emitTypingStart, emitTypingStop } = useSockets();

  const user = useAppSelector(selectCurrentUser);
  const replyingTo = useAppSelector(selectReplyingTo);
  const isVoiceRecording = useAppSelector(selectIsVoiceRecording);

  const [text, setText] = useState("");
  const isTypingRef = useRef(false);
  const typingTimerRef = useRef<number | null>(null);
  const {
    isUploadingMedia,
    pendingAttachments,
    stageFiles,
    removePendingAttachment,
    clearPendingAttachments,
    uploadAndSendPending,
  } = useMessageAttachments(connection);

  const stopTypingNow = useCallback(() => {
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      emitTypingStop(connection.room_id);
    }
  }, [connection.room_id, emitTypingStop]);

  useEffect(() => {
    return () => {
      stopTypingNow();
    };
  }, [stopTypingNow]);

  const handleTextChange = (nextValue: string) => {
    setText(nextValue);
    if (!nextValue.trim()) {
      stopTypingNow();
      return;
    }
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      emitTypingStart(connection.room_id);
    }
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }
    typingTimerRef.current = window.setTimeout(() => {
      isTypingRef.current = false;
      emitTypingStop(connection.room_id);
      typingTimerRef.current = null;
    }, TYPING_STOP_DELAY_MS);
  };

  const handlePreviewPendingItem = (clicked: PendingAttachmentItem) => {
    const previewable = pendingAttachments.filter(
      (item) => item.descriptor.isPreviewableFullscreen && Boolean(item.previewUrl)
    );
    const index = previewable.findIndex((item) => item.id === clicked.id);
    dispatch(
      openLightbox({
        items: previewable.map((item) => ({
          url: item.previewUrl as string,
          previewMode: item.descriptor.previewMode,
          fileName: item.file.name,
          mimeType: item.file.type,
          caption: item.file.name,
        })),
        initialIndex: index >= 0 ? index : 0,
      })
    );
  };

  if (isVoiceRecording) {
    return <VoiceRecorderBar connection={connection} />;
  }

  const hasPending = pendingAttachments.length > 0;
  const canSend = (text.trim().length > 0 || hasPending) && !isUploadingMedia;

  const handleSend = async () => {
    if (!user || isUploadingMedia) return;
    stopTypingNow();

    if (hasPending) {
      const ok = await uploadAndSendPending(text);
      if (ok) setText("");
      return;
    }

    const clean = text.trim();
    if (!clean) return;

    const outgoing = createOptimisticChatMessage({
      connection,
      sender: user,
      msgType: "text",
      text: clean,
      replyingTo,
    });

    sendChatMessage(outgoing);
    setText("");
    if (replyingTo) {
      dispatch(setReplyingTo(null));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <div className="border-t bg-sidebar-header z-10 pb-safe">
      {replyingTo && (
        <ReplyPreviewBanner
          replyingTo={replyingTo}
          onDismiss={() => dispatch(setReplyingTo(null))}
        />
      )}

      <MediaPreviewStrip
        items={pendingAttachments}
        isUploading={isUploadingMedia}
        onRemove={removePendingAttachment}
        onClearAll={clearPendingAttachments}
        onPreviewItem={handlePreviewPendingItem}
      />

      <div className="flex items-end gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5">
        <EmojiPickerPopover
          onSelectEmoji={(emoji) => handleTextChange(`${text}${emoji}`)}
        />

        <AttachmentMenuPopover
          isUploading={isUploadingMedia}
          onSelectFiles={stageFiles}
          onOpenCamera={() => dispatch(openCameraDialog("chat"))}
        />

        <Textarea
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={stopTypingNow}
          placeholder={hasPending ? "Add a caption..." : "Type a message..."}
          rows={1}
          disabled={isUploadingMedia}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl bg-background px-3.5 py-2.5 text-sm"
        />

        {canSend || isUploadingMedia ? (
          <Button
            type="button"
            size="icon"
            disabled={isUploadingMedia}
            onClick={() => void handleSend()}
            className="shrink-0 mb-0.5 size-10 rounded-full"
            aria-label="Send message"
          >
            {isUploadingMedia ? (
              <Loader2Icon className="size-4.5 animate-spin" />
            ) : (
              <SendHorizontalIcon className="size-4.5" />
            )}
          </Button>
        ) : (
          <IconButton
            tooltip="Record voice message"
            variant="secondary"
            className="shrink-0 mb-0.5 size-10"
            onClick={() => dispatch(setVoiceRecording(true))}
          >
            <MicIcon className="size-5" />
          </IconButton>
        )}
      </div>
    </div>
  );
}
