import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import type { PendingAttachmentItem } from "@/components/shared/MediaPreviewStrip";
import { MEDIA_LIMITS } from "@/constants/constant";
import { createOptimisticChatMessage } from "@/features/chat/utils/messageFactory";
import { useFileUpload } from "@/hooks/useFileUpload";
import { isImageFile, revokeObjectUrlSafe } from "@/lib/utils/file";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectCurrentUser, selectReplyingTo } from "@/store/selectors";
import { setReplyingTo } from "@/store/slices/chatSlice";
import type { ChatConnection } from "@/types/models";

const MAX_STAGED_FILES = 10;

export function useMessageAttachments(connection: ChatConnection) {
  const dispatch = useAppDispatch();
  const { sendChatMessage } = useSockets();
  const user = useAppSelector(selectCurrentUser);
  const replyingTo = useAppSelector(selectReplyingTo);
  const { isUploading: isUploadingMedia, uploadMany } = useFileUpload();

  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachmentItem[]>([]);
  const pendingRef = useRef<PendingAttachmentItem[]>([]);

  useEffect(() => {
    pendingRef.current = pendingAttachments;
  }, [pendingAttachments]);

  const clearPendingAttachments = useCallback(() => {
    pendingRef.current.forEach((item) => revokeObjectUrlSafe(item.previewUrl));
    setPendingAttachments([]);
  }, []);

  // Clear previews if user switches conversations or unmounts
  useEffect(() => {
    return () => {
      pendingRef.current.forEach((item) => revokeObjectUrlSafe(item.previewUrl));
    };
  }, [connection.room_id]);

  const stageFiles = useCallback((files: File[]) => {
    if (files.length === 0) return;

    const validFiles = files.filter((file) => {
      if (!isImageFile(file) && file.size > MEDIA_LIMITS.MAX_DOCUMENT_BYTES) {
        toast.error(`"${file.name}" exceeds the 5 MB limit`);
        return false;
      }
      return true;
    });
    if (validFiles.length === 0) return;

    setPendingAttachments((prev) => {
      const remainingSlots = MAX_STAGED_FILES - prev.length;
      if (remainingSlots <= 0) {
        toast.info(`You can attach up to ${MAX_STAGED_FILES} files at once`);
        return prev;
      }
      const nextItems: PendingAttachmentItem[] = validFiles
        .slice(0, remainingSlots)
        .map((file) => {
          const isImg = isImageFile(file);
          return {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file,
            kind: isImg ? "image" : "file",
            previewUrl: isImg ? URL.createObjectURL(file) : null,
          };
        });
      return [...prev, ...nextItems];
    });
  }, []);

  const stagePhotoFiles = useCallback((files: File[]) => stageFiles(files), [stageFiles]);

  const stageDocumentFile = useCallback(
    (file: File | undefined) => {
      if (file) stageFiles([file]);
    },
    [stageFiles]
  );

  const removePendingAttachment = useCallback((id: string) => {
    setPendingAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      revokeObjectUrlSafe(target?.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const uploadAndSendPending = useCallback(
    async (captionText?: string): Promise<boolean> => {
      if (pendingAttachments.length === 0 || !user) return false;

      const uploaded = await uploadMany(pendingAttachments.map((item) => item.file));
      if (uploaded.length === 0) return false;

      const cleanCaption = captionText?.trim();
      let captionConsumed = false;

      uploaded.forEach((result, idx) => {
        const source = pendingAttachments[idx];
        const isImg = source ? source.kind === "image" : true;
        const text = isImg
          ? !captionConsumed && cleanCaption
            ? ((captionConsumed = true), cleanCaption)
            : undefined
          : source?.file.name ?? "Attachment";

        sendChatMessage(
          createOptimisticChatMessage({
            connection,
            sender: user,
            msgType: isImg ? "image" : "file",
            text,
            file: result.url,
            replyingTo: idx === 0 ? replyingTo : null,
          })
        );
      });

      if (replyingTo) {
        dispatch(setReplyingTo(null));
      }
      clearPendingAttachments();
      return true;
    },
    [clearPendingAttachments, connection, dispatch, pendingAttachments, replyingTo, sendChatMessage, uploadMany, user]
  );

  return {
    isUploadingMedia,
    pendingAttachments,
    uploadPhotoFiles: stagePhotoFiles,
    uploadDocumentFile: stageDocumentFile,
    removePendingAttachment,
    clearPendingAttachments,
    uploadAndSendPending,
  };
}
