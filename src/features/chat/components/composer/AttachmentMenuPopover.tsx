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
        <PopoverContent side="top" align="start" className="w-52 p-2">
          <div className="grid gap-1">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-accent transition-colors cursor-pointer text-left"
            >
              <div className="flex size-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
                <ImageIcon className="size-4" />
              </div>
              <span className="font-medium">Photos</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenCamera();
              }}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-accent transition-colors cursor-pointer text-left"
            >
              <div className="flex size-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-500">
                <CameraIcon className="size-4" />
              </div>
              <span className="font-medium">Camera</span>
            </button>

            <button
              type="button"
              onClick={() => docInputRef.current?.click()}
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-accent transition-colors cursor-pointer text-left"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-500">
                <FileTextIcon className="size-4" />
              </div>
              <div className="min-w-0">
                <span className="block font-medium leading-tight">Document / Media</span>
                <span className="block text-[11px] text-muted-foreground">
                  PDF, Word, Audio &amp; more · {MEDIA_LIMITS.MAX_DOCUMENT_LABEL}
                </span>
              </div>
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
