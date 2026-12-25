import { useCallback } from "react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { STATUS_CAPTIONS, STATUS_TOASTS } from "@/constants/constant";
import { createOptimisticChatMessage } from "@/features/chat/utils/messageFactory";
import { uploadSingleFileToS3 } from "@/lib/api/services/uploadService";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveConnection,
  selectCameraDialog,
  selectCurrentUser,
} from "@/store/selectors";
import { uploadUserAvatarThunk } from "@/store/slices/authSlice";
import { addMyStatusSlide } from "@/store/slices/statusSlice";

/**
 * Routes a photo from the global camera dialog to whichever feature opened it.
 * Always uploads to S3 (POST /api/users/images) for status/chat — never base64.
 */
export function useGlobalCameraCapture() {
  const dispatch = useAppDispatch();
  const { sendChatMessage } = useSockets();
  const user = useAppSelector(selectCurrentUser);
  const activeConnection = useAppSelector(selectActiveConnection);
  const { target } = useAppSelector(selectCameraDialog);

  return useCallback(
    async (file: File) => {
      if (!user) return;

      switch (target) {
        case "profile":
          void dispatch(uploadUserAvatarThunk({ id: user._id, file }));
          return;

        case "status": {
          try {
            const uploaded = await uploadSingleFileToS3(file);
            dispatch(
              addMyStatusSlide({
                imageUrl: uploaded.url,
                caption: STATUS_CAPTIONS.CAMERA_PHOTO,
              })
            );
            toast.success(STATUS_TOASTS.CAMERA_POSTED);
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "Failed to upload status photo"
            );
          }
          return;
        }

        case "chat": {
          if (!activeConnection) return;
          try {
            const uploaded = await uploadSingleFileToS3(file);
            sendChatMessage(
              createOptimisticChatMessage({
                connection: activeConnection,
                sender: user,
                msgType: "image",
                file: uploaded.url,
              })
            );
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "Failed to upload camera photo"
            );
          }
        }
      }
    },
    [activeConnection, dispatch, sendChatMessage, target, user]
  );
}
