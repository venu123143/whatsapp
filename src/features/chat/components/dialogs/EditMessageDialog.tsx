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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMessage || !draft.trim()) return;
    setIsSaving(true);
    try {
      await editChatMessage(editingMessage, draft.trim());
      dispatch(setEditingMessage(null));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={Boolean(editingMessage)}
      onOpenChange={(open) => {
        if (!open) dispatch(setEditingMessage(null));
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Message</DialogTitle>
          <DialogDescription>
            Update your message text below. Everyone in this conversation will
            see the updated message.
          </DialogDescription>
        </DialogHeader>

        {editingMessage && (
          <div className="rounded-xl chat-wallpaper p-4 pr-6 flex justify-end">
            <div className="relative rounded-lg rounded-tr-none bg-bubble-outgoing text-bubble-outgoing-foreground px-3 py-2 text-sm max-w-[85%] shadow-sm">
              <BubbleTail direction="outgoing" />
              <p className="break-words">{editingMessage.message}</p>
              <p className="text-[10px] opacity-70 text-right mt-1">
                {formatMessageTime(editingMessage.date)}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            placeholder="Edit your message..."
            autoFocus
          />

          <DialogFooter>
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
              disabled={
                isSaving ||
                !draft.trim() ||
                draft.trim() === editingMessage?.message
              }
            >
              {isSaving ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <CheckIcon className="size-4" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
