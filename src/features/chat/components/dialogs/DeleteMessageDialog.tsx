import { useState } from "react";
import { Loader2Icon } from "lucide-react";
import { useSockets } from "@/app/providers/SocketProvider";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectDeletingMessage } from "@/store/selectors";
import { setDeletingMessage } from "@/store/slices/chatSlice";

export function DeleteMessageDialog() {
  const dispatch = useAppDispatch();
  const { deleteChatMessage } = useSockets();
  const deletingMessage = useAppSelector(selectDeletingMessage);
  const [busyMode, setBusyMode] = useState<"me" | "everyone" | null>(null);

  const isOutgoing = Boolean(deletingMessage?.isMyMsg);

  const handleDelete = async (mode: "me" | "everyone") => {
    if (!deletingMessage) return;
    setBusyMode(mode);
    try {
      await deleteChatMessage(deletingMessage, mode);
      dispatch(setDeletingMessage(null));
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <AlertDialog
      open={Boolean(deletingMessage)}
      onOpenChange={(open) => {
        if (!open && !busyMode) dispatch(setDeletingMessage(null));
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete message?</AlertDialogTitle>
          <AlertDialogDescription>
            {isOutgoing
              ? "Choose whether to delete this message only for yourself or for everyone in this conversation."
              : "This message will be removed only from your view."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col-reverse sm:flex-row gap-2">
          <AlertDialogCancel disabled={Boolean(busyMode)}>
            Cancel
          </AlertDialogCancel>
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(busyMode)}
            onClick={() => void handleDelete("me")}
          >
            {busyMode === "me" && <Loader2Icon className="size-4 animate-spin" />}
            Delete for me
          </Button>
          {isOutgoing && (
            <Button
              type="button"
              variant="destructive"
              disabled={Boolean(busyMode)}
              onClick={() => void handleDelete("everyone")}
            >
              {busyMode === "everyone" && (
                <Loader2Icon className="size-4 animate-spin" />
              )}
              Delete for everyone
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
