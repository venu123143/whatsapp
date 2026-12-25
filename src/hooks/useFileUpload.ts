import { useCallback, useState } from "react";
import { toast } from "sonner";
import {
  uploadFilesToS3,
  uploadSingleFileToS3,
  type UploadFilesOptions,
} from "@/lib/api/services/uploadService";
import type { UploadedS3Image } from "@/lib/api/services/usersApi";

/**
 * Reusable React hook for uploading images/files/audio to S3 via POST /api/users/images.
 * Always resolves remote URLs (never base64).
 */
export function useFileUpload() {
  const [isUploading, setIsUploading] = useState(false);

  const uploadMany = useCallback(
    async (files: File[], options?: UploadFilesOptions): Promise<UploadedS3Image[]> => {
      if (files.length === 0) return [];
      setIsUploading(true);
      try {
        return await uploadFilesToS3(files, options);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "File upload failed. Please try again.");
        return [];
      } finally {
        setIsUploading(false);
      }
    },
    []
  );

  const uploadOne = useCallback(
    async (file: File, options?: UploadFilesOptions): Promise<UploadedS3Image | null> => {
      setIsUploading(true);
      try {
        return await uploadSingleFileToS3(file, options);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "File upload failed. Please try again.");
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    []
  );

  return { isUploading, uploadMany, uploadOne };
}
