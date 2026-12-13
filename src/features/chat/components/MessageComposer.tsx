import { useRef, useState } from "react";
import EmojiPicker, { Theme, type EmojiClickData } from "emoji-picker-react";
import {
  CameraIcon,
  FileTextIcon,
  ImageIcon,
  Loader2Icon,
  MicIcon,
  PaperclipIcon,
  SendHorizontalIcon,
  SmileIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "@/app/providers/ThemeProvider";
import { useSockets } from "@/app/providers/SocketProvider";
import { IconButton } from "@/components/shared/IconButton";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { VoiceRecorderBar } from "@/features/chat/components/VoiceRecorderBar";
import { usersApi } from "@/lib/api/services/usersApi";
import { blobToBase64, compressImageToDataUrl } from "@/lib/utils/file";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
import { setReplyingTo } from "@/store/slices/chatSlice";
import { openCameraDialog, setVoiceRecording } from "@/store/slices/uiSlice";
import type { ChatConnection, ChatMessage } from "@/types/models";

export function MessageComposer({
  connection,
}: {
  connection: ChatConnection;
}) {
  const dispatch = useAppDispatch();
  const { resolvedTheme } = useTheme();
  const { sendChatMessage } = useSockets();

  const user = useAppSelector((s) => s.auth.user);
  const replyingTo = useAppSelector((s) => s.chat.replyingTo);
  const isVoiceRecording = useAppSelector((s) => s.ui.isVoiceRecording);

  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);

  if (isVoiceRecording) {
    return <VoiceRecorderBar connection={connection} />;
  }

  const buildReplyPayload = () => {
    if (!replyingTo) return null;
    return {
      id: replyingTo._id ?? replyingTo.date,
      message: replyingTo.message,
      name: formatDisplayName(
        replyingTo.sender?.name,
        replyingTo.sender?.mobile
      ),
    };
  };

  const handleSendText = () => {
    const clean = text.trim();
    if (!clean || !user) return;

    const outgoing: ChatMessage = {
      clientTempId: `temp-${Date.now()}-${Math.random()}`,
      room_id: connection.room_id,
      message: clean,
      date: new Date().toISOString(),
      msgType: "text",
      conn_type: connection.conn_type,
      isMyMsg: true,
      seen: false,
      send: false,
      replyFor: buildReplyPayload(),
      sender: {
        id: user._id,
        name: user.name,
        mobile: user.mobile,
        profile: user.profile,
      },
    };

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

  const handleEmojiSelect = (emojiData: EmojiClickData) => {
    setText((prev) => `${prev}${emojiData.emoji}`);
  };

  const handlePhotosSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setAttachOpen(false);
    if (files.length === 0 || !user) return;

    setIsUploadingMedia(true);
    try {
      // Try S3 upload through global axiosClient first; fall back seamlessly to compressed data URL
      let imageUrls: string[] = [];
      try {
        const s3Result = await usersApi.uploadChatImages(files);
        imageUrls = (s3Result?.data ?? [])
          .map((item) => item.url)
          .filter(Boolean);
      } catch {
        imageUrls = await Promise.all(
          files.map((file) => compressImageToDataUrl(file))
        );
      }

      for (const fileUrl of imageUrls) {
        const imgMsg: ChatMessage = {
          clientTempId: `temp-img-${Date.now()}-${Math.random()}`,
          room_id: connection.room_id,
          message: "image",
          date: new Date().toISOString(),
          msgType: "image",
          conn_type: connection.conn_type,
          file: fileUrl,
          isMyMsg: true,
          seen: false,
          send: false,
          replyFor: buildReplyPayload(),
          sender: {
            id: user._id,
            name: user.name,
            mobile: user.mobile,
            profile: user.profile,
          },
        };
        sendChatMessage(imgMsg);
      }

      if (replyingTo) dispatch(setReplyingTo(null));
    } catch {
      toast.error("Failed to attach selected image");
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleDocumentSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    setAttachOpen(false);
    if (!file || !user) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Please select a file smaller than 5 MB");
      return;
    }

    setIsUploadingMedia(true);
    try {
      const base64Doc = await blobToBase64(file);
      const docMsg: ChatMessage = {
        clientTempId: `temp-doc-${Date.now()}`,
        room_id: connection.room_id,
        message: file.name,
        date: new Date().toISOString(),
        msgType: "file",
        conn_type: connection.conn_type,
        file: base64Doc,
        isMyMsg: true,
        seen: false,
        send: false,
        replyFor: buildReplyPayload(),
        sender: {
          id: user._id,
          name: user.name,
          mobile: user.mobile,
          profile: user.profile,
        },
      };
      sendChatMessage(docMsg);
      if (replyingTo) dispatch(setReplyingTo(null));
    } catch {
      toast.error("Unable to attach file");
    } finally {
      setIsUploadingMedia(false);
    }
  };

  return (
    <div className="border-t bg-sidebar-header z-10 pb-safe">
      {/* Reply Preview Banner */}
      {replyingTo && (
        <div className="flex items-center justify-between gap-3 px-4 pt-2.5 pb-1 animate-in slide-in-from-bottom-2 duration-150">
          <div className="flex-1 rounded-xl border-l-4 border-primary bg-muted/70 px-3 py-1.5 min-w-0">
            <p className="text-xs font-semibold text-primary truncate">
              {replyingTo.isMyMsg
                ? "You"
                : formatDisplayName(
                    replyingTo.sender?.name,
                    replyingTo.sender?.mobile
                  )}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {replyingTo.message}
            </p>
          </div>
          <IconButton
            tooltip="Cancel reply"
            size="icon-sm"
            onClick={() => dispatch(setReplyingTo(null))}
          >
            <XIcon className="size-4" />
          </IconButton>
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => void handlePhotosSelected(e)}
      />
      <input
        ref={docInputRef}
        type="file"
        className="hidden"
        onChange={(e) => void handleDocumentSelected(e)}
      />

      {/* Main Input Bar */}
      <div className="flex items-end gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5">
        {/* Emoji Picker Popover */}
        <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
          <PopoverTrigger asChild>
            <IconButton tooltip="Emoji" className="shrink-0 mb-0.5">
              <SmileIcon className="size-5" />
            </IconButton>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="start"
            className="w-auto border-0 bg-transparent p-0 shadow-none"
          >
            <EmojiPicker
              onEmojiClick={handleEmojiSelect}
              theme={resolvedTheme === "dark" ? Theme.DARK : Theme.LIGHT}
              lazyLoadEmojis
              width={320}
              height={390}
            />
          </PopoverContent>
        </Popover>

        {/* Attachments Popover */}
        <Popover open={attachOpen} onOpenChange={setAttachOpen}>
          <PopoverTrigger asChild>
            <IconButton
              tooltip="Attach media"
              className="shrink-0 mb-0.5"
              disabled={isUploadingMedia}
            >
              {isUploadingMedia ? (
                <Loader2Icon className="size-5 animate-spin text-primary" />
              ) : (
                <PaperclipIcon className="size-5" />
              )}
            </IconButton>
          </PopoverTrigger>
          <PopoverContent side="top" align="start" className="w-52 p-2">
            <div className="grid gap-1">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-accent transition-colors cursor-pointer text-left"
              >
                <div className="flex size-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
                  <ImageIcon className="size-4" />
                </div>
                <span className="font-medium">Photos</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAttachOpen(false);
                  dispatch(openCameraDialog("chat"));
                }}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-accent transition-colors cursor-pointer text-left"
              >
                <div className="flex size-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-500">
                  <CameraIcon className="size-4" />
                </div>
                <span className="font-medium">Camera</span>
              </button>

              <button
                type="button"
                onClick={() => docInputRef.current?.click()}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-accent transition-colors cursor-pointer text-left"
              >
                <div className="flex size-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-500">
                  <FileTextIcon className="size-4" />
                </div>
                <span className="font-medium">Document</span>
              </button>
            </div>
          </PopoverContent>
        </Popover>

        {/* Auto-growing Textarea */}
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl bg-background px-3.5 py-2.5 text-sm"
        />

        {/* Send or Voice Note Trigger */}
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
