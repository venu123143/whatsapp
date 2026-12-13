import { useCallback } from "react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { createOptimisticChatMessage } from "@/features/chat/utils/messageFactory";
import {
  STATUS_CAPTIONS,
  STATUS_TOASTS,
} from "@/features/status/constants/status.constants";
import { usersApi } from "@/lib/api/services/usersApi";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveConnection,
  selectCameraDialog,
  selectCurrentUser,
} from "@/store/selectors";
import { uploadUserAvatarThunk } from "@/store/slices/authSlice";
import { addMyStatusSlide } from "@/store/slices/statusSlice";

/**
 * Routes a photo from the global camera dialog to whichever feature opened it:
 * profile avatar, status update, or the active chat.
 */
export function useGlobalCameraCapture() {
  const dispatch = useAppDispatch();
  const { sendChatMessage } = useSockets();
  const user = useAppSelector(selectCurrentUser);
  const activeConnection = useAppSelector(selectActiveConnection);
  const { target } = useAppSelector(selectCameraDialog);

  return useCallback(
    async (file: File, dataUrl: string) => {
      if (!user) return;

      switch (target) {
        case "profile":
          void dispatch(uploadUserAvatarThunk({ id: user._id, file }));
          return;

        case "status":
          dispatch(addMyStatusSlide({ imageUrl: dataUrl, caption: STATUS_CAPTIONS.CAMERA_PHOTO }));
          toast.success(STATUS_TOASTS.CAMERA_POSTED);
          return;

        case "chat": {
          if (!activeConnection) return;
          let imageUrl = dataUrl;
          try {
            const uploaded = await usersApi.uploadChatImages([file]);
            imageUrl = uploaded?.data?.[0]?.url ?? dataUrl;
          } catch {
            // Upload failed: fall back to sending the captured data URL inline.
          }
          sendChatMessage(
            createOptimisticChatMessage({
              connection: activeConnection,
              sender: user,
              msgType: "image",
              file: imageUrl,
            })
          );
        }
      }
    },
    [activeConnection, dispatch, sendChatMessage, target, user]
  );
}
