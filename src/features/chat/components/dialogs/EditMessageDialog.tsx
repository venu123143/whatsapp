import { useEffect, useState } from "react";
import { CheckIcon, Loader2Icon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { BubbleTail } from "@/features/chat/components/message/BubbleTail";
import { formatMessageTime } from "@/lib/utils/date";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectEditingMessage } from "@/store/selectors";
import { setEditingMessage } from "@/store/slices/chatSlice";

export function EditMessageDialog() {
  const dispatch = useAppDispatch();
  const { editChatMessage } = useSockets();
  const editingMessage = useAppSelector(selectEditingMessage);

  const [draft, setDraft] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setDraft(editingMessage?.message ?? "");
  }, [editingMessage]);

  const trimmed = draft.trim();
  const unchanged = trimmed === (editingMessage?.message ?? "").trim();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMessage || !trimmed || unchanged) return;
    setIsSaving(true);
    try {
      await editChatMessage(editingMessage, trimmed);
      dispatch(setEditingMessage(null));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={Boolean(editingMessage)}
      onOpenChange={(open) => {
        if (!open && !isSaving) dispatch(setEditingMessage(null));
      }}
    >
      <DialogContent className="flex max-h-[85dvh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b px-5 py-4 pr-12 text-left">
          <DialogTitle>Edit Message</DialogTitle>
          <DialogDescription>
            Update your message text below. Everyone in this conversation will
            see the updated message.
          </DialogDescription>
        </DialogHeader>

        <form
          id="edit-message-form"
          onSubmit={(e) => void handleSave(e)}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4"
        >
          {editingMessage && (
            <div className="shrink-0 rounded-xl chat-wallpaper p-3.5 pr-5 flex justify-end overflow-hidden">
              <div className="relative flex max-h-40 w-full max-w-[90%] flex-col rounded-lg rounded-tr-none bg-bubble-outgoing text-bubble-outgoing-foreground px-3 py-2 text-sm shadow-sm">
                <BubbleTail direction="outgoing" />
                <div className="min-h-0 overflow-y-auto pr-1">
                  <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed text-xs sm:text-sm">
                    {editingMessage.message}
                  </p>
                </div>
                <p className="shrink-0 text-[10px] opacity-70 text-right mt-1">
                  {formatMessageTime(editingMessage.date)}
                </p>
              </div>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col gap-1.5">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={5}
              placeholder="Edit your message..."
              autoFocus
              className="field-sizing-fixed min-h-28 max-h-56 w-full resize-none overflow-y-auto whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm leading-relaxed"
            />
            <div className="flex justify-end text-[11px] text-muted-foreground tabular-nums">
              {draft.length.toLocaleString()} characters
            </div>
          </div>
        </form>

        <DialogFooter className="shrink-0 border-t bg-card px-5 py-3.5">
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => dispatch(setEditingMessage(null))}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-message-form"
            disabled={isSaving || !trimmed || unchanged}
          >
            {isSaving ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <CheckIcon className="size-4" />
            )}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
