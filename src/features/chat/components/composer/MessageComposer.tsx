import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { Loader2Icon, MicIcon, SendHorizontalIcon, TypeIcon } from "lucide-react";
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
import { FormattingToolbar } from "@/features/chat/components/composer/FormattingToolbar";
import { ReplyPreviewBanner } from "@/features/chat/components/composer/ReplyPreviewBanner";
import { VoiceRecorderBar } from "@/features/chat/components/composer/VoiceRecorderBar";
import { FormattedMessageText } from "@/features/chat/components/message/FormattedMessageText";
import { useMessageAttachments } from "@/features/chat/hooks/useMessageAttachments";
import { createOptimisticChatMessage } from "@/features/chat/utils/messageFactory";
import {
  applyTextFormat,
  detectPastedCode,
  getFormatAction,
  resolveFormatShortcut,
  wrapInCodeBlock,
  type FormatActionId,
} from "@/features/chat/utils/textFormatting";
import { cn } from "@/lib/utils/cn";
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
  const [showToolbar, setShowToolbar] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [lastRawPaste, setLastRawPaste] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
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
      setShowPreview(false);
      setLastRawPaste(null);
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

  const applyFormat = (actionId: FormatActionId) => {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? text.length;
    const end = textarea?.selectionEnd ?? text.length;
    const result = applyTextFormat(text, start, end, getFormatAction(actionId));
    handleTextChange(result.value);
    window.requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(result.selectionStart, result.selectionEnd);
    });
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = e.clipboardData.getData("text/plain");
    if (!pasted) return;

    const textarea = e.currentTarget;
    const start = textarea.selectionStart ?? text.length;
    const end = textarea.selectionEnd ?? text.length;
    const before = text.slice(0, start);
    const after = text.slice(end);

    // Don't double-wrap if user is already pasting inside an open fenced code block.
    const fenceCountBefore = (before.match(/```/g) ?? []).length;
    if (fenceCountBefore % 2 === 1) return;

    const detection = detectPastedCode(pasted);
    if (!detection.isCode) return;

    e.preventDefault();
    const rawCombined = `${before}${pasted}${after}`;
    const wrapped = wrapInCodeBlock(pasted, detection.language);
    const leadingNewline = before.length > 0 && !before.endsWith("\n") ? "\n" : "";
    const trailingNewline = after.length > 0 && !after.startsWith("\n") ? "\n" : "";
    const nextValue = `${before}${leadingNewline}${wrapped}${trailingNewline}${after}`;

    setLastRawPaste(rawCombined);
    setShowToolbar(true);
    handleTextChange(nextValue);

    const nextCursor = before.length + leadingNewline.length + wrapped.length;
    window.requestAnimationFrame(() => {
      textarea.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleUndoAutoFormat = () => {
    if (lastRawPaste === null) return;
    handleTextChange(lastRawPaste);
    setLastRawPaste(null);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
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
      if (ok) {
        setText("");
        setShowPreview(false);
        setLastRawPaste(null);
      }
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
    setShowPreview(false);
    setLastRawPaste(null);
    if (replyingTo) {
      dispatch(setReplyingTo(null));
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const shortcutAction = resolveFormatShortcut(e);
    if (shortcutAction) {
      e.preventDefault();
      applyFormat(shortcutAction);
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const hasCodeFence = text.includes("```");

  return (
    <div className="border-t bg-sidebar-header z-10 pb-safe">
      {replyingTo && (
        <ReplyPreviewBanner
          replyingTo={replyingTo}
          onDismiss={() => dispatch(setReplyingTo(null))}
        />
      )}

      {(showToolbar || lastRawPaste !== null) && (
        <FormattingToolbar
          onApplyFormat={applyFormat}
          showPreview={showPreview}
          onTogglePreview={() => setShowPreview((prev) => !prev)}
          hasText={text.trim().length > 0}
          undoPasteAvailable={lastRawPaste !== null}
          onUndoAutoFormat={handleUndoAutoFormat}
        />
      )}

      {showPreview && text.trim().length > 0 && (
        <div className="border-b bg-muted/20 px-3 sm:px-4 py-2">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Message Preview
          </p>
          <div className="max-h-40 overflow-y-auto rounded-xl bg-bubble-outgoing px-3 py-2 text-sm text-bubble-outgoing-foreground shadow-2xs">
            <FormattedMessageText
              text={text}
              className="whitespace-pre-wrap break-words leading-relaxed"
            />
          </div>
        </div>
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

        <IconButton
          tooltip={showToolbar ? "Hide formatting" : "Format text & code"}
          className={cn("shrink-0 mb-0.5 hidden sm:inline-flex", showToolbar && "bg-accent text-foreground")}
          onClick={() => setShowToolbar((prev) => !prev)}
        >
          <TypeIcon className="size-4.5" />
        </IconButton>

        <AttachmentMenuPopover
          isUploading={isUploadingMedia}
          onSelectFiles={stageFiles}
          onOpenCamera={() => dispatch(openCameraDialog("chat"))}
        />

        <Textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={stopTypingNow}
          placeholder={hasPending ? "Add a caption..." : "Type a message... (*bold* _italic_ ```code```)"}
          rows={1}
          disabled={isUploadingMedia}
          className={cn(
            "min-h-10 flex-1 resize-none rounded-2xl bg-background px-3.5 py-2.5 text-sm",
            hasCodeFence ? "max-h-52 font-mono text-[13px]" : "max-h-36"
          )}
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
