import { MEDIA_LIMITS } from "@/constants/constant";
import { usersApi, type UploadedS3Image } from "@/lib/api/services/usersApi";
import { compressImageToFile, isImageFile } from "@/lib/utils/file";

export interface UploadFilesOptions {
  compressImages?: boolean;
  maxDimension?: number;
  quality?: number;
  signal?: AbortSignal;
}

/**
 * Reusable S3/R2 file upload helper powered by POST /api/users/images.
 * Handles optional image compression to a real `File` (zero base64),
 * automatically splits large selections into batches of 5, and always returns remote URLs.
 */
export async function uploadFilesToS3(
  files: File[],
  options: UploadFilesOptions = {}
): Promise<UploadedS3Image[]> {
  if (files.length === 0) return [];

  const {
    compressImages = true,
    maxDimension = MEDIA_LIMITS.IMAGE_MAX_DIMENSION_PX,
    quality = MEDIA_LIMITS.IMAGE_COMPRESSION_QUALITY,
    signal,
  } = options;

  const prepared = await Promise.all(
    files.map((file) =>
      compressImages && isImageFile(file)
        ? compressImageToFile(file, maxDimension, quality)
        : Promise.resolve(file)
    )
  );

  const batchSize = MEDIA_LIMITS.MAX_S3_BATCH_IMAGES;
  const uploaded: UploadedS3Image[] = [];

  for (let i = 0; i < prepared.length; i += batchSize) {
    const batch = prepared.slice(i, i + batchSize);
    const response = await usersApi.uploadChatImages(batch, signal);
    const items = response?.data ?? [];
    if (items.length === 0) {
      throw new Error("Upload succeeded but server returned no file URLs.");
    }
    uploaded.push(...items.filter((item) => Boolean(item.url)));
  }

  return uploaded;
}

export async function uploadSingleFileToS3(
  file: File,
  options: UploadFilesOptions = {}
): Promise<UploadedS3Image> {
  const results = await uploadFilesToS3([file], options);
  const first = results[0];
  if (!first?.url) {
    throw new Error("Failed to obtain uploaded file URL.");
  }
  return first;
}
