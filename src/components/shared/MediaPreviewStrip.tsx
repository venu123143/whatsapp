import { EyeIcon, FileAudioIcon, FileTextIcon, FileVideoIcon, Loader2Icon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatFileSize, type FileDescriptor } from "@/lib/utils/file";
import type { MessageType } from "@/types/models";

export interface PendingAttachmentItem {
  id: string;
  file: File;
  descriptor: FileDescriptor;
  msgType: Exclude<MessageType, "notification" | "text">;
  previewUrl: string | null;
}

interface MediaPreviewStripProps {
  items: PendingAttachmentItem[];
  isUploading?: boolean;
  onRemove: (id: string) => void;
  onClearAll?: () => void;
  onPreviewItem?: (item: PendingAttachmentItem) => void;
}

function AttachmentIcon({ descriptor }: { descriptor: FileDescriptor }) {
  if (descriptor.kind === "audio") return <FileAudioIcon className="size-4.5" />;
  if (descriptor.kind === "video") return <FileVideoIcon className="size-4.5" />;
  return <FileTextIcon className="size-4.5" />;
}

/**
 * Reusable attachment preview strip rendered above the chat composer before sending.
 * Works generically for any file type registered in `FILE_TYPE_REGISTRY`.
 */
export function MediaPreviewStrip({
  items,
  isUploading = false,
  onRemove,
  onClearAll,
  onPreviewItem,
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
        {items.map((item) => {
          const { descriptor } = item;
          const canPreview = descriptor.isPreviewableFullscreen && Boolean(item.previewUrl);

          return (
            <div
              key={item.id}
              className="group relative shrink-0 overflow-hidden rounded-xl border bg-card shadow-2xs"
            >
              {descriptor.previewMode === "image" && item.previewUrl ? (
                <button
                  type="button"
                  onClick={() => onPreviewItem?.(item)}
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
                <button
                  type="button"
                  onClick={() => {
                    if (canPreview) onPreviewItem?.(item);
                  }}
                  disabled={!canPreview}
                  className={cn(
                    "flex h-20 w-56 items-center gap-2.5 px-3 pr-7 text-left transition-colors",
                    canPreview ? "cursor-pointer hover:bg-muted/50" : "cursor-default"
                  )}
                  aria-label={canPreview ? `Preview ${item.file.name}` : item.file.name}
                >
                  <div
                    className={cn(
                      "flex size-10 shrink-0 flex-col items-center justify-center rounded-lg ring-1",
                      descriptor.badgeClass
                    )}
                  >
                    <AttachmentIcon descriptor={descriptor} />
                    <span className="text-[7.5px] font-bold leading-none mt-0.5">
                      {descriptor.label}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-foreground">
                      {item.file.name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span>{formatFileSize(item.file.size)}</span>
                      {canPreview && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center gap-0.5 font-medium text-primary">
                            <EyeIcon className="size-3" />
                            Preview
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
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
          );
        })}
      </div>
    </div>
  );
}
