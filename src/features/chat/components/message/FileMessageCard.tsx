import { DownloadIcon, FileTextIcon } from "lucide-react";
import type { ChatMessage } from "@/types/models";

export function FileMessageCard({ message }: { message: ChatMessage }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-black/10 dark:bg-black/20 p-2.5 min-w-[210px]">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
          <FileTextIcon className="size-4.5" />
        </div>
        <span className="truncate text-xs font-medium">
          {message.message || "Attachment"}
        </span>
      </div>
      {message.file && (
        <a
          href={message.file}
          target="_blank"
          rel="noopener noreferrer"
          download={message.message || "document"}
          className="rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10"
          aria-label={`Download ${message.message || "document"}`}
        >
          <DownloadIcon className="size-4" />
        </a>
      )}
    </div>
  );
}
