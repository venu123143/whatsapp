import { useCallback } from "react";
import { toast } from "sonner";
import { STATUS_CAPTIONS, STATUS_TOASTS } from "@/constants/constant";
import { useFilePicker } from "@/hooks/useFilePicker";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useAppDispatch } from "@/store";
import { addMyStatusSlide } from "@/store/slices/statusSlice";
import { openCameraDialog } from "@/store/slices/uiSlice";

/** Everything needed to post a new status slide: gallery upload (S3 URL) or camera capture. */
export function useStatusComposer() {
  const dispatch = useAppDispatch();
  const { isUploading, uploadOne } = useFileUpload();

  const postImageFile = useCallback(
    async (file: File) => {
      const uploaded = await uploadOne(file);
      if (!uploaded?.url) return;
      dispatch(
        addMyStatusSlide({
          imageUrl: uploaded.url,
          caption: STATUS_CAPTIONS.UPLOADED_PHOTO,
        })
      );
      toast.success(STATUS_TOASTS.UPLOADED);
    },
    [dispatch, uploadOne]
  );

  const { inputRef, openPicker, handleChange } = useFilePicker(postImageFile);
  const openCamera = useCallback(() => dispatch(openCameraDialog("status")), [dispatch]);

  return {
    fileInputRef: inputRef,
    openFilePicker: openPicker,
    handleFileChange: handleChange,
    openCamera,
    isUploading,
  };
}
