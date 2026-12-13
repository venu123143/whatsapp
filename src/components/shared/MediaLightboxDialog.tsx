import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  RotateCcwIcon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { IconButton } from "@/components/shared/IconButton";
import { useDraggable } from "@/hooks/useDraggable";
import { cn } from "@/lib/utils/cn";

export interface LightboxItem {
  url: string;
  caption?: string;
  timestamp?: string;
}

interface MediaLightboxDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: LightboxItem[];
  initialIndex?: number;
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

  const handleDownload = () => {
    const a = document.createElement("a");
    a.href = currentItem.url;
    a.download = `whatsapp-media-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-none w-screen h-[100dvh] rounded-none border-0 bg-black/95 p-0 flex flex-col justify-between overflow-hidden"
      >
        <DialogTitle className="sr-only">Media Viewer</DialogTitle>

        {/* Top Toolbar */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent z-20 text-white">
          <div className="text-sm font-medium truncate">
            {items.length > 1
              ? `${currentIndex + 1} of ${items.length}`
              : currentItem.caption ?? "Photo"}
          </div>
          <div className="flex items-center gap-1">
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
          className="relative flex-1 flex items-center justify-center overflow-hidden select-none"
          onWheel={(e) => {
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

          <div
            {...dragHandlers}
            className="touch-none cursor-grab active:cursor-grabbing flex items-center justify-center"
            style={{
              transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${zoom})`,
            }}
          >
            <img
              src={currentItem.url}
              alt={currentItem.caption ?? "Full view"}
              draggable={false}
              className="max-h-[78dvh] max-w-[92vw] object-contain rounded-lg shadow-2xl"
            />
          </div>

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
          <div className="flex items-center justify-center gap-2 px-4 py-3 bg-black/75 overflow-x-auto z-20">
            {items.map((item, idx) => (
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
                    : "border-transparent opacity-50 hover:opacity-80"
                )}
              >
                <img
                  src={item.url}
                  alt={`Thumbnail ${idx + 1}`}
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
