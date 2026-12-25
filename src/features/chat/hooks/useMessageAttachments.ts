import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { createOptimisticChatMessage } from "@/features/chat/utils/messageFactory";
import { usersApi } from "@/lib/api/services/usersApi";
import { MEDIA_LIMITS } from "@/constants/constant";
import { blobToBase64, compressImageToDataUrl } from "@/lib/utils/file";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectCurrentUser, selectReplyingTo } from "@/store/selectors";
import { setReplyingTo } from "@/store/slices/chatSlice";
import type { ChatConnection } from "@/types/models";

export function useMessageAttachments(connection: ChatConnection) {
  const dispatch = useAppDispatch();
  const { sendChatMessage } = useSockets();
  const user = useAppSelector(selectCurrentUser);
  const replyingTo = useAppSelector(selectReplyingTo);

  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const uploadPhotoFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0 || !user) return;

      setIsUploadingMedia(true);
      try {
        let imageUrls: string[] = [];
        try {
          const s3Result = await usersApi.uploadChatImages(
            files.slice(0, MEDIA_LIMITS.MAX_S3_BATCH_IMAGES)
          );
          imageUrls = (s3Result?.data ?? [])
            .map((item) => item.url)
            .filter(Boolean);
        } catch {
          imageUrls = await Promise.all(
            files.map((file) =>
              compressImageToDataUrl(
                file,
                MEDIA_LIMITS.IMAGE_MAX_DIMENSION_PX,
                MEDIA_LIMITS.IMAGE_COMPRESSION_QUALITY
              )
            )
          );
        }

        for (const fileUrl of imageUrls) {
          const msg = createOptimisticChatMessage({
            connection,
            sender: user,
            msgType: "image",
            file: fileUrl,
            replyingTo,
          });
          sendChatMessage(msg);
        }

        if (replyingTo) {
          dispatch(setReplyingTo(null));
        }
      } catch {
        toast.error("Failed to attach selected image");
      } finally {
        setIsUploadingMedia(false);
      }
    },
    [connection, dispatch, replyingTo, sendChatMessage, user]
  );

  const uploadDocumentFile = useCallback(
    async (file: File | undefined) => {
      if (!file || !user) return;

      if (file.size > MEDIA_LIMITS.MAX_DOCUMENT_BYTES) {
        toast.error("Please select a file smaller than 5 MB");
        return;
      }

      setIsUploadingMedia(true);
      try {
        const base64Doc = await blobToBase64(file);
        const docMsg = createOptimisticChatMessage({
          connection,
          sender: user,
          msgType: "file",
          text: file.name,
          file: base64Doc,
          replyingTo,
        });
        sendChatMessage(docMsg);
        if (replyingTo) {
          dispatch(setReplyingTo(null));
        }
      } catch {
        toast.error("Unable to attach file");
      } finally {
        setIsUploadingMedia(false);
      }
    },
    [connection, dispatch, replyingTo, sendChatMessage, user]
  );

  return {
    isUploadingMedia,
    uploadPhotoFiles,
    uploadDocumentFile,
  };
}
