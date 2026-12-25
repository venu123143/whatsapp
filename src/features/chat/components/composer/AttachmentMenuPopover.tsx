import { useRef, useState } from "react";
import {
  CameraIcon,
  FileTextIcon,
  ImageIcon,
  Loader2Icon,
  PaperclipIcon,
} from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MEDIA_LIMITS } from "@/constants/constant";

interface AttachmentMenuPopoverProps {
  isUploading: boolean;
  onSelectFiles: (files: File[]) => void;
  onOpenCamera: () => void;
}

export function AttachmentMenuPopover({
  isUploading,
  onSelectFiles,
  onOpenCamera,
}: AttachmentMenuPopoverProps) {
  const [open, setOpen] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <>
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          setOpen(false);
          onSelectFiles(files);
        }}
      />
      <input
        ref={docInputRef}
        type="file"
        accept={MEDIA_LIMITS.FILE_ACCEPT}
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          setOpen(false);
          onSelectFiles(files);
        }}
      />

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <IconButton
            tooltip="Attach media"
            className="shrink-0 mb-0.5"
            disabled={isUploading}
          >
            {isUploading ? (
              <Loader2Icon className="size-5 animate-spin text-primary" />
            ) : (
              <PaperclipIcon className="size-5" />
            )}
          </IconButton>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          sideOffset={8}
          className="w-56 rounded-xl p-1.5 shadow-lg"
        >
          <div className="grid gap-0.5">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm hover:bg-accent transition-colors cursor-pointer text-left"
            >
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-sky-500/15 text-sky-500">
                <ImageIcon className="size-3.5" />
              </div>
              <span className="font-medium whitespace-nowrap">Photos</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenCamera();
              }}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm hover:bg-accent transition-colors cursor-pointer text-left"
            >
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-rose-500/15 text-rose-500">
                <CameraIcon className="size-3.5" />
              </div>
              <span className="font-medium whitespace-nowrap">Camera</span>
            </button>

            <button
              type="button"
              onClick={() => docInputRef.current?.click()}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm hover:bg-accent transition-colors cursor-pointer text-left"
            >
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-violet-500/15 text-violet-500">
                <FileTextIcon className="size-3.5" />
              </div>
              <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <span className="font-medium whitespace-nowrap">Document</span>
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  Max {MEDIA_LIMITS.MAX_DOCUMENT_LABEL}
                </span>
              </div>
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
