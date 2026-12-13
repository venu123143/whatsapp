import { useCallback } from "react";
import { toast } from "sonner";
import {
  STATUS_CAPTIONS,
  STATUS_TOASTS,
} from "@/features/status/constants/status.constants";
import { useFilePicker } from "@/hooks/useFilePicker";
import { MEDIA_LIMITS } from "@/lib/constants";
import { compressImageToDataUrl } from "@/lib/utils/file";
import { useAppDispatch } from "@/store";
import { addMyStatusSlide } from "@/store/slices/statusSlice";
import { openCameraDialog } from "@/store/slices/uiSlice";

/** Everything needed to post a new status slide: gallery upload or camera capture. */
export function useStatusComposer() {
  const dispatch = useAppDispatch();

  const postImageFile = useCallback(
    async (file: File) => {
      const dataUrl = await compressImageToDataUrl(
        file,
        MEDIA_LIMITS.IMAGE_MAX_DIMENSION_PX,
        MEDIA_LIMITS.IMAGE_COMPRESSION_QUALITY
      );
      dispatch(addMyStatusSlide({ imageUrl: dataUrl, caption: STATUS_CAPTIONS.UPLOADED_PHOTO }));
      toast.success(STATUS_TOASTS.UPLOADED);
    },
    [dispatch]
  );

  const { inputRef, openPicker, handleChange } = useFilePicker(postImageFile);
  const openCamera = useCallback(() => dispatch(openCameraDialog("status")), [dispatch]);

  return { fileInputRef: inputRef, openFilePicker: openPicker, handleFileChange: handleChange, openCamera };
}
