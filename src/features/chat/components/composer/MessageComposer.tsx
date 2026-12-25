import { useCallback, useEffect, useRef, useState } from "react";
import { MicIcon, SendHorizontalIcon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import { IconButton } from "@/components/shared/IconButton";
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
import { openCameraDialog, setVoiceRecording } from "@/store/slices/uiSlice";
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
  const { isUploadingMedia, uploadPhotoFiles, uploadDocumentFile } =
    useMessageAttachments(connection);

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

  if (isVoiceRecording) {
    return <VoiceRecorderBar connection={connection} />;
  }

  const handleSendText = () => {
    const clean = text.trim();
    if (!clean || !user) return;

    stopTypingNow();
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
      handleSendText();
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

      <div className="flex items-end gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5">
        <EmojiPickerPopover
          onSelectEmoji={(emoji) => handleTextChange(`${text}${emoji}`)}
        />

        <AttachmentMenuPopover
          isUploading={isUploadingMedia}
          onSelectPhotos={(files) => void uploadPhotoFiles(files)}
          onSelectDocument={(file) => void uploadDocumentFile(file)}
          onOpenCamera={() => dispatch(openCameraDialog("chat"))}
        />

        <Textarea
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={stopTypingNow}
          placeholder="Type a message..."
          rows={1}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl bg-background px-3.5 py-2.5 text-sm"
        />

        {text.trim().length > 0 ? (
          <Button
            type="button"
            size="icon"
            onClick={handleSendText}
            className="shrink-0 mb-0.5 size-10 rounded-full"
            aria-label="Send message"
          >
            <SendHorizontalIcon className="size-4.5" />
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
