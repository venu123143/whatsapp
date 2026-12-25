import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileAudioIcon,
  FileTextIcon,
  FileVideoIcon,
  RotateCcwIcon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { IconButton } from "@/components/shared/IconButton";
import { TextFilePreview } from "@/components/shared/TextFilePreview";
import type { FilePreviewMode } from "@/constants/constant";
import { useDraggable } from "@/hooks/useDraggable";
import { cn } from "@/lib/utils/cn";
import { downloadFile, getFileDescriptor, type FileDescriptor } from "@/lib/utils/file";

export interface LightboxItem {
  url: string;
  previewMode?: FilePreviewMode;
  fileName?: string;
  mimeType?: string;
  caption?: string;
  timestamp?: string;
}

interface MediaLightboxDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: LightboxItem[];
  initialIndex?: number;
}

function resolveItemDescriptor(item: LightboxItem): FileDescriptor {
  const descriptor = getFileDescriptor({
    url: item.url,
    name: item.fileName ?? item.caption,
    mimeType: item.mimeType,
  });
  if (item.previewMode) {
    return {
      ...descriptor,
      previewMode: item.previewMode,
      isPreviewableInline: item.previewMode !== "none" && item.previewMode !== "image",
      isPreviewableFullscreen: item.previewMode !== "none",
    };
  }
  // Default untyped media URLs (e.g. avatar/CDN image URLs without extensions) to image viewer.
  if (descriptor.previewMode === "none" && !item.fileName && !item.mimeType) {
    return { ...descriptor, kind: "image", previewMode: "image" };
  }
  return descriptor;
}

function PreviewTypeIcon({ descriptor, className }: { descriptor: FileDescriptor; className?: string }) {
  if (descriptor.kind === "audio") return <FileAudioIcon className={className} />;
  if (descriptor.kind === "video") return <FileVideoIcon className={className} />;
  return <FileTextIcon className={className} />;
}

export function MediaLightboxDialog({
  open,
  onOpenChange,
  items,
  initialIndex = 0,
}: MediaLightboxDialogProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const { position, resetPosition, dragHandlers } = useDraggable();

  useEffect(() => {
    if (open) {
      setCurrentIndex(Math.min(Math.max(0, initialIndex), Math.max(0, items.length - 1)));
      setZoom(1);
      resetPosition();
    }
  }, [open, initialIndex, items.length, resetPosition]);

  const goPrev = useCallback(() => {
    setZoom(1);
    resetPosition();
    setCurrentIndex((idx) => (idx > 0 ? idx - 1 : idx));
  }, [resetPosition]);

  const goNext = useCallback(() => {
    setZoom(1);
    resetPosition();
    setCurrentIndex((idx) => (idx < items.length - 1 ? idx + 1 : idx));
  }, [items.length, resetPosition]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") goPrev();
      if (event.key === "ArrowRight") goNext();
      if (event.key === "+") setZoom((z) => Math.min(3.5, +(z + 0.25).toFixed(2)));
      if (event.key === "-") setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, goNext, goPrev]);

  const currentItem = items[currentIndex];
  if (!currentItem) return null;

  const descriptor = resolveItemDescriptor(currentItem);
  const isImage = descriptor.previewMode === "image";
  const isDocumentFrame = descriptor.previewMode === "iframe" || descriptor.previewMode === "text";
  const isPdfIframe = descriptor.previewMode === "iframe" && descriptor.ext === ".pdf";
  const isMarkdownText = descriptor.previewMode === "text" && descriptor.label === "MD";
  const displayTitle =
    currentItem.fileName ||
    (items.length > 1
      ? `${currentIndex + 1} of ${items.length}`
      : currentItem.caption ?? descriptor.sublabel);

  const handleDownload = () => {
    const fallbackName = `whatsapp-media-${Date.now()}${descriptor.ext || (isImage ? ".jpg" : "")}`;
    void downloadFile(currentItem.url, currentItem.fileName ?? fallbackName);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="inset-0 top-0 left-0 translate-x-0 translate-y-0 w-screen h-[100dvh] max-w-none sm:max-w-none max-h-[100dvh] rounded-none border-0 bg-black/95 p-0 gap-0 shadow-none flex flex-col justify-between overflow-hidden"
      >
        <DialogTitle className="sr-only">
          {isImage ? "Media Viewer" : `${descriptor.sublabel}: ${displayTitle}`}
        </DialogTitle>

        {/* Top Toolbar */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-3 bg-gradient-to-b from-black/85 to-transparent z-20 text-white">
          <div className="flex min-w-0 items-center gap-2.5">
            {!isImage && (
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1",
                  descriptor.badgeClass
                )}
              >
                <PreviewTypeIcon descriptor={descriptor} className="size-3.5" />
                {descriptor.label}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{displayTitle}</p>
              {!isImage && items.length > 1 && (
                <p className="text-[11px] text-white/60">
                  {currentIndex + 1} of {items.length}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {isImage ? (
              <>
                <IconButton
                  tooltip="Zoom out"
                  className="text-white hover:bg-white/15"
                  onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                >
                  <ZoomOutIcon className="size-4" />
                </IconButton>
                <IconButton
                  tooltip="Zoom in"
                  className="text-white hover:bg-white/15"
                  onClick={() => setZoom((z) => Math.min(3.5, +(z + 0.25).toFixed(2)))}
                >
                  <ZoomInIcon className="size-4" />
                </IconButton>
                <IconButton
                  tooltip="Reset view"
                  className="text-white hover:bg-white/15"
                  onClick={() => {
                    setZoom(1);
                    resetPosition();
                  }}
                >
                  <RotateCcwIcon className="size-4" />
                </IconButton>
              </>
            ) : (
              <IconButton
                tooltip="Open in new tab"
                className="text-white hover:bg-white/15"
                onClick={() => window.open(currentItem.url, "_blank", "noopener,noreferrer")}
              >
                <ExternalLinkIcon className="size-4" />
              </IconButton>
            )}
            <IconButton
              tooltip="Download"
              className="text-white hover:bg-white/15"
              onClick={handleDownload}
            >
              <DownloadIcon className="size-4" />
            </IconButton>
            <IconButton
              tooltip="Close"
              className="text-white hover:bg-white/15"
              onClick={() => onOpenChange(false)}
            >
              <XIcon className="size-5" />
            </IconButton>
          </div>
        </div>

        {/* Main Stage */}
        <div
          className={cn(
            "relative min-h-0 flex-1 flex items-center justify-center overflow-hidden select-none",
            isDocumentFrame ? "px-3 sm:px-16 pb-4 pt-1" : "px-12 sm:px-20 py-2"
          )}
          onClick={(e) => {
            if (e.target === e.currentTarget) onOpenChange(false);
          }}
          onWheel={(e) => {
            if (!isImage) return;
            const delta = e.deltaY > 0 ? -0.2 : 0.2;
            setZoom((z) => Math.max(0.5, Math.min(3.5, +(z + delta).toFixed(2))));
          }}
        >
          {currentIndex > 0 && (
            <IconButton
              tooltip="Previous"
              size="icon-lg"
              className="absolute left-3 sm:left-6 z-20 bg-black/50 text-white hover:bg-black/75"
              onClick={goPrev}
            >
              <ChevronLeftIcon className="size-6" />
            </IconButton>
          )}

          {descriptor.previewMode === "image" && (
            <div
              {...dragHandlers}
              className="touch-none cursor-grab active:cursor-grabbing flex items-center justify-center max-h-full max-w-full"
              style={{
                transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${zoom})`,
              }}
            >
              <img
                src={currentItem.url}
                alt={currentItem.caption ?? "Full view"}
                draggable={false}
                className="max-h-[82dvh] max-w-[calc(100vw-6rem)] sm:max-w-[calc(100vw-10rem)] object-contain rounded-lg shadow-2xl"
              />
            </div>
          )}

          {descriptor.previewMode === "iframe" && (
            <div className="h-full w-full max-w-6xl overflow-hidden rounded-xl border border-white/15 bg-neutral-900 shadow-2xl">
              <iframe
                key={currentItem.url}
                src={isPdfIframe ? `${currentItem.url}#toolbar=1&navpanes=0` : currentItem.url}
                title={displayTitle}
                className="size-full bg-white"
              />
            </div>
          )}

          {descriptor.previewMode === "text" && (
            <div className="h-full w-full max-w-5xl overflow-hidden rounded-xl border border-white/15 shadow-2xl">
              <TextFilePreview
                key={currentItem.url}
                url={currentItem.url}
                fileName={displayTitle}
                isMarkdown={isMarkdownText}
                fullHeight
              />
            </div>
          )}

          {descriptor.previewMode === "video" && (
            <video
              key={currentItem.url}
              src={currentItem.url}
              controls
              autoPlay
              className="max-h-[82dvh] max-w-[calc(100vw-6rem)] sm:max-w-[calc(100vw-10rem)] rounded-xl bg-black shadow-2xl"
            />
          )}

          {descriptor.previewMode === "audio" && (
            <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-2xl border border-white/15 bg-white/5 p-8 text-center text-white shadow-2xl backdrop-blur-sm">
              <div className={cn("flex size-20 items-center justify-center rounded-2xl ring-1", descriptor.badgeClass)}>
                <FileAudioIcon className="size-10" />
              </div>
              <div className="min-w-0 max-w-full">
                <p className="truncate text-base font-medium">{displayTitle}</p>
                <p className="text-xs text-white/60 mt-1">{descriptor.sublabel}</p>
              </div>
              <audio key={currentItem.url} src={currentItem.url} controls autoPlay className="w-full" />
            </div>
          )}

          {descriptor.previewMode === "none" && (
            <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border border-white/15 bg-white/5 p-8 text-center text-white shadow-2xl backdrop-blur-sm">
              <div className={cn("flex size-20 flex-col items-center justify-center rounded-2xl ring-1", descriptor.badgeClass)}>
                <PreviewTypeIcon descriptor={descriptor} className="size-9" />
                <span className="text-[10px] font-bold mt-1">{descriptor.label}</span>
              </div>
              <div className="min-w-0 max-w-full">
                <p className="truncate text-base font-medium">{displayTitle}</p>
                <p className="text-xs text-white/60 mt-1">
                  Inline preview isn&apos;t available for this file type.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                <DownloadIcon className="size-4" />
                Download file
              </button>
            </div>
          )}

          {currentIndex < items.length - 1 && (
            <IconButton
              tooltip="Next"
              size="icon-lg"
              className="absolute right-3 sm:right-6 z-20 bg-black/50 text-white hover:bg-black/75"
              onClick={goNext}
            >
              <ChevronRightIcon className="size-6" />
            </IconButton>
          )}
        </div>

        {/* Thumbnail Strip */}
        {items.length > 1 && (
          <div className="shrink-0 flex items-center justify-center gap-2 px-4 py-3 bg-black/75 overflow-x-auto z-20">
            {items.map((item, idx) => {
              const itemDesc = resolveItemDescriptor(item);
              return (
                <button
                  key={`${item.url}-${idx}`}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setZoom(1);
                    resetPosition();
                  }}
                  className={cn(
                    "size-12 shrink-0 rounded-md overflow-hidden border-2 transition-all cursor-pointer",
                    idx === currentIndex
                      ? "border-primary scale-105 opacity-100"
                      : "border-transparent opacity-55 hover:opacity-90"
                  )}
                  title={item.fileName ?? item.caption}
                >
                  {itemDesc.previewMode === "image" ? (
                    <img
                      src={item.url}
                      alt={`Thumbnail ${idx + 1}`}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className={cn("flex size-full flex-col items-center justify-center", itemDesc.badgeClass)}>
                      <PreviewTypeIcon descriptor={itemDesc} className="size-4" />
                      <span className="text-[8px] font-bold leading-none mt-0.5">
                        {itemDesc.label}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
