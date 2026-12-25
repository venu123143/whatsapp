import { useState } from "react";
import {
  ChevronUpIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  FileAudioIcon,
  FileTextIcon,
  FileVideoIcon,
  Maximize2Icon,
} from "lucide-react";
import { TextFilePreview } from "@/components/shared/TextFilePreview";
import { cn } from "@/lib/utils/cn";
import {
  downloadFile,
  getFileDescriptor,
  type FileDescriptor,
} from "@/lib/utils/file";
import { useAppDispatch } from "@/store";
import { openLightbox } from "@/store/slices/uiSlice";
import type { ChatMessage } from "@/types/models";

interface FileMessageCardProps {
  message: ChatMessage;
  isOutgoing?: boolean;
}

function DescriptorIcon({ descriptor, className }: { descriptor: FileDescriptor; className?: string }) {
  if (descriptor.kind === "audio") return <FileAudioIcon className={className} />;
  if (descriptor.kind === "video") return <FileVideoIcon className={className} />;
  return <FileTextIcon className={className} />;
}

export function FileMessageCard({
  message,
  isOutgoing = false,
}: FileMessageCardProps) {
  const dispatch = useAppDispatch();
  const [showInlinePreview, setShowInlinePreview] = useState(false);

  const fileUrl = message.file ?? "";
  const fileName = message.message?.trim() || "Attachment";
  const descriptor = getFileDescriptor({ name: fileName, url: fileUrl });
  const isPdfIframe = descriptor.previewMode === "iframe" && descriptor.ext === ".pdf";
  const isMarkdownText = descriptor.previewMode === "text" && descriptor.label === "MD";

  const handleOpenFullscreen = () => {
    if (!fileUrl) return;
    dispatch(
      openLightbox({
        items: [
          {
            url: fileUrl,
            previewMode: descriptor.previewMode,
            fileName,
            caption: fileName,
            timestamp: message.date,
          },
        ],
        initialIndex: 0,
      })
    );
  };

  const handleDownload = () => {
    if (!fileUrl) return;
    void downloadFile(fileUrl, fileName);
  };

  const surfaceClass = isOutgoing
    ? "bg-black/20 border-white/10"
    : "bg-black/5 dark:bg-black/25 border-border/60";

  const actionBtnClass = isOutgoing
    ? "text-white/90 hover:bg-white/15"
    : "text-foreground/85 hover:bg-black/10 dark:hover:bg-white/10";

  const hasActions = Boolean(fileUrl);
  const canInlinePreview = hasActions && descriptor.isPreviewableInline;
  const canFullscreen = hasActions && descriptor.isPreviewableFullscreen;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border transition-all",
        canInlinePreview ? "w-[260px] sm:w-[320px]" : "min-w-[230px] max-w-[310px]",
        surfaceClass
      )}
    >
      {/* Lazy-mounted inline preview area for any previewable file type */}
      {showInlinePreview && canInlinePreview && (
        <div
          className={cn(
            "relative w-full border-b border-black/10",
            descriptor.previewMode === "iframe"
              ? "h-[280px] sm:h-[320px] bg-white"
              : descriptor.previewMode === "text"
              ? "bg-card"
              : "bg-black/90"
          )}
        >
          {descriptor.previewMode === "iframe" && (
            <iframe
              src={isPdfIframe ? `${fileUrl}#toolbar=0&navpanes=0&view=FitH` : fileUrl}
              title={`Preview ${fileName}`}
              className="size-full border-0"
            />
          )}

          {descriptor.previewMode === "text" && (
            <TextFilePreview url={fileUrl} fileName={fileName} isMarkdown={isMarkdownText} />
          )}

          {descriptor.previewMode === "video" && (
            <video src={fileUrl} controls className="max-h-[300px] w-full bg-black" />
          )}

          {descriptor.previewMode === "audio" && (
            <div className="p-3 bg-card/95">
              <audio src={fileUrl} controls className="w-full" />
            </div>
          )}

          {canFullscreen && descriptor.previewMode !== "audio" && descriptor.previewMode !== "text" && (
            <button
              type="button"
              onClick={handleOpenFullscreen}
              className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white shadow-sm backdrop-blur-xs transition-colors hover:bg-black/85 cursor-pointer"
              title="Open full-screen preview"
            >
              <Maximize2Icon className="size-3" />
              Full screen
            </button>
          )}
        </div>
      )}

      {/* Generic File Header */}
      <div className="flex items-center gap-3 p-2.5">
        <div
          className={cn(
            "flex size-11 shrink-0 flex-col items-center justify-center rounded-lg ring-1",
            descriptor.badgeClass
          )}
        >
          <DescriptorIcon descriptor={descriptor} className="size-5" />
          <span className="text-[8px] font-extrabold leading-none tracking-wider mt-0.5">
            {descriptor.label}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium leading-snug" title={fileName}>
            {fileName}
          </p>
          <p className="text-[11px] opacity-70 mt-0.5">{descriptor.sublabel}</p>
        </div>

        {!canInlinePreview && hasActions && (
          <div className="flex shrink-0 items-center gap-0.5">
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn("rounded-full p-2 transition-colors", actionBtnClass)}
              aria-label={`Open ${fileName}`}
              title="Open"
            >
              <ExternalLinkIcon className="size-4" />
            </a>
            <button
              type="button"
              onClick={handleDownload}
              className={cn("rounded-full p-2 transition-colors cursor-pointer", actionBtnClass)}
              aria-label={`Download ${fileName}`}
              title="Download"
            >
              <DownloadIcon className="size-4" />
            </button>
          </div>
        )}
      </div>

      {/* Action Bar for Inline-Previewable Files */}
      {canInlinePreview && (
        <div
          className={cn(
            "flex items-center justify-between gap-1 border-t px-1.5 py-1",
            isOutgoing ? "border-white/10" : "border-border/50"
          )}
        >
          <button
            type="button"
            onClick={() => setShowInlinePreview((prev) => !prev)}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer",
              actionBtnClass
            )}
          >
            {showInlinePreview ? (
              <>
                <ChevronUpIcon className="size-3.5" />
                Hide preview
              </>
            ) : (
              <>
                <EyeIcon className="size-3.5" />
                Preview
              </>
            )}
          </button>

          {canFullscreen && (
            <button
              type="button"
              onClick={handleOpenFullscreen}
              className={cn(
                "inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer",
                actionBtnClass
              )}
              aria-label={`Open ${fileName} in full screen`}
              title="Full screen"
            >
              <Maximize2Icon className="size-3.5" />
            </button>
          )}

          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex items-center justify-center rounded-lg px-2 py-1.5 transition-colors",
              actionBtnClass
            )}
            aria-label={`Open ${fileName} in new tab`}
            title="Open in new tab"
          >
            <ExternalLinkIcon className="size-3.5" />
          </a>

          <button
            type="button"
            onClick={handleDownload}
            className={cn(
              "inline-flex items-center justify-center rounded-lg px-2 py-1.5 transition-colors cursor-pointer",
              actionBtnClass
            )}
            aria-label={`Download ${fileName}`}
            title="Download"
          >
            <DownloadIcon className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
