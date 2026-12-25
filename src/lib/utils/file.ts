import {
  DEFAULT_FILE_TYPE_META,
  FILE_TYPE_REGISTRY,
  type FileKind,
  type FilePreviewMode,
} from "@/constants/constant";
import type { MessageType } from "@/types/models";

/**
 * Client-side generic file & media helpers driven by `FILE_TYPE_REGISTRY`.
 * Strictly avoids base64 / data URLs: compresses images to real `File` (Blob) for upload
 * and uses `URL.createObjectURL` for instant local previews (always revoke after use).
 */

export interface FileDescriptor {
  kind: FileKind;
  previewMode: FilePreviewMode;
  label: string;
  sublabel: string;
  badgeClass: string;
  iconColorClass: string;
  ext: string;
  isPreviewableInline: boolean;
  isPreviewableFullscreen: boolean;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** idx;
  return `${value < 10 && idx > 0 ? value.toFixed(1) : Math.round(value)} ${units[idx]}`;
}

export function getFileExtension(nameOrUrl?: string | null): string {
  if (!nameOrUrl) return "";
  const clean = nameOrUrl.split(/[?#]/)[0]?.trim() ?? "";
  const base = clean.split("/").pop() ?? clean;
  const lastDot = base.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === base.length - 1) return "";
  return base.slice(lastDot).toLowerCase();
}

export function getFileBaseName(nameOrUrl?: string | null): string {
  if (!nameOrUrl) return "";
  const clean = nameOrUrl.split(/[?#]/)[0]?.trim() ?? "";
  return (clean.split("/").pop() ?? clean).trim().toLowerCase();
}

function matchFileTypeRule(input: {
  file?: File;
  name?: string | null;
  url?: string | null;
  mimeType?: string | null;
}) {
  const mime = (input.mimeType ?? input.file?.type ?? "").trim().toLowerCase();
  const ext = getFileExtension(input.name ?? input.file?.name) || getFileExtension(input.url);
  const baseName =
    getFileBaseName(input.name ?? input.file?.name) || getFileBaseName(input.url);

  return (
    (ext ? FILE_TYPE_REGISTRY.find((entry) => entry.extensions.includes(ext)) : undefined) ??
    (baseName
      ? FILE_TYPE_REGISTRY.find((entry) => entry.basenames?.includes(baseName))
      : undefined) ??
    (mime ? FILE_TYPE_REGISTRY.find((entry) => entry.mimes.includes(mime)) : undefined) ??
    (mime
      ? FILE_TYPE_REGISTRY.find((entry) =>
          entry.mimePrefixes?.some((prefix) => mime.startsWith(prefix))
        )
      : undefined)
  );
}

export function getFileDescriptor(input: {
  file?: File;
  name?: string | null;
  url?: string | null;
  mimeType?: string | null;
}): FileDescriptor {
  const ext = getFileExtension(input.name ?? input.file?.name) || getFileExtension(input.url);
  const matched = matchFileTypeRule(input);

  const meta = matched ?? DEFAULT_FILE_TYPE_META;
  const extLabel = ext ? ext.slice(1).toUpperCase().slice(0, 5) : meta.label;

  return {
    kind: meta.kind,
    previewMode: meta.previewMode,
    label: matched?.kind === "document" && matched.previewMode === "none" ? extLabel : meta.label,
    sublabel: meta.sublabel,
    badgeClass: meta.badgeClass,
    iconColorClass: meta.iconColorClass,
    ext,
    isPreviewableInline: meta.previewMode !== "none" && meta.previewMode !== "image",
    isPreviewableFullscreen: meta.previewMode !== "none",
  };
}

export function hasKnownFileMatch(input: {
  file?: File;
  name?: string | null;
  url?: string | null;
  mimeType?: string | null;
}): boolean {
  return Boolean(matchFileTypeRule(input));
}

export function isSupportedFile(
  file: File,
  allowedKinds?: readonly FileKind[]
): boolean {
  if (!hasKnownFileMatch({ file })) return false;
  if (!allowedKinds?.length) return true;
  return allowedKinds.includes(getFileDescriptor({ file }).kind);
}

export function isImageFile(file: File): boolean {
  return getFileDescriptor({ file }).kind === "image";
}

export function resolveMessageType(
  descriptor: Pick<FileDescriptor, "kind">
): Exclude<MessageType, "notification" | "text"> {
  if (descriptor.kind === "image") return "image";
  if (descriptor.kind === "audio") return "audio";
  if (descriptor.kind === "video") return "video";
  return "file";
}

/**
 * Triggers a real file download even for cross-origin S3/R2 URLs served with
 * Content-Disposition: inline. Falls back to opening in a new tab if CORS blocks fetch.
 */
export async function downloadFile(url: string, fileName?: string): Promise<void> {
  const resolvedName = fileName?.trim() || `whatsapp-file-${Date.now()}`;
  if (url.startsWith("blob:")) {
    const a = document.createElement("a");
    a.href = url;
    a.download = resolvedName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = resolvedName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export function compressImageToFile(
  file: File,
  maxDimension = 1440,
  quality = 0.84
): Promise<File> {
  if (!isImageFile(file) || file.type === "image/gif") {
    return Promise.resolve(file);
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const ratio = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
          resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export function revokeObjectUrlSafe(url?: string | null): void {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}
