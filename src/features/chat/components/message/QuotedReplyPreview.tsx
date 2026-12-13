import type { ReplyReference } from "@/types/models";

interface QuotedReplyPreviewProps {
  replyFor: ReplyReference;
  onJump: (replyId: string) => void;
}

export function QuotedReplyPreview({
  replyFor,
  onJump,
}: QuotedReplyPreviewProps) {
  return (
    <button
      type="button"
      onClick={() => onJump(replyFor.id)}
      className="mb-1.5 flex w-full flex-col rounded-lg border-l-4 border-primary bg-black/10 dark:bg-black/25 px-2.5 py-1.5 text-left text-xs transition-opacity hover:opacity-85 cursor-pointer"
    >
      <span className="font-semibold text-primary truncate">
        {replyFor.name || "Quoted Message"}
      </span>
      <span className="line-clamp-2 opacity-80">{replyFor.message}</span>
    </button>
  );
}
