import { useState } from "react";
import { useSockets } from "@/app/providers/SocketProvider";
import { ConfirmAlertDialog } from "@/components/shared/ConfirmAlertDialog";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectDeletingMessage } from "@/store/selectors";
import { setDeletingMessage } from "@/store/slices/chatSlice";

export function DeleteMessageDialog() {
  const dispatch = useAppDispatch();
  const { deleteChatMessage } = useSockets();
  const deletingMessage = useAppSelector(selectDeletingMessage);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!deletingMessage) return;
    setIsDeleting(true);
    try {
      await deleteChatMessage(deletingMessage);
      dispatch(setDeletingMessage(null));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <ConfirmAlertDialog
      open={Boolean(deletingMessage)}
      onOpenChange={(open) => {
        if (!open) dispatch(setDeletingMessage(null));
      }}
      title="Delete message for everyone?"
      description="This message will be replaced with a deleted notice for all participants in this chat."
      confirmLabel="Delete for Everyone"
      variant="destructive"
      isLoading={isDeleting}
      onConfirm={() => void handleConfirmDelete()}
    />
  );
}
