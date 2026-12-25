import { FileTextIcon, Loader2Icon, XIcon } from "lucide-react";
import { formatFileSize } from "@/lib/utils/file";

export interface PendingAttachmentItem {
  id: string;
  file: File;
  kind: "image" | "file";
  previewUrl: string | null;
}

interface MediaPreviewStripProps {
  items: PendingAttachmentItem[];
  isUploading?: boolean;
  onRemove: (id: string) => void;
  onClearAll?: () => void;
  onPreviewImage?: (item: PendingAttachmentItem) => void;
}

/**
 * Reusable attachment preview strip rendered above the chat composer before sending.
 * Uses ephemeral object URLs for instant image previews (never base64).
 */
export function MediaPreviewStrip({
  items,
  isUploading = false,
  onRemove,
  onClearAll,
  onPreviewImage,
}: MediaPreviewStripProps) {
  if (items.length === 0) return null;

  return (
    <div className="border-b bg-muted/35 px-3 sm:px-4 py-2.5">
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-medium">
          {isUploading
            ? "Uploading attachments..."
            : `${items.length} attachment${items.length === 1 ? "" : "s"} ready to send`}
        </span>
        {!isUploading && onClearAll && items.length > 1 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
        {items.map((item) => (
          <div
            key={item.id}
            className="group relative shrink-0 overflow-hidden rounded-xl border bg-card shadow-2xs"
          >
            {item.kind === "image" && item.previewUrl ? (
              <button
                type="button"
                onClick={() => onPreviewImage?.(item)}
                className="block size-20 cursor-zoom-in overflow-hidden"
                aria-label={`Preview ${item.file.name}`}
              >
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="size-full object-cover transition-transform duration-150 group-hover:scale-105"
                />
              </button>
            ) : (
              <div className="flex h-20 w-44 items-center gap-2.5 px-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <FileTextIcon className="size-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-foreground">
                    {item.file.name}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatFileSize(item.file.size)}
                  </p>
                </div>
              </div>
            )}

            {isUploading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                <Loader2Icon className="size-5 animate-spin text-white" />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`Remove ${item.file.name}`}
                className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-black/65 text-white opacity-90 transition-opacity hover:bg-black cursor-pointer"
              >
                <XIcon className="size-3" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
