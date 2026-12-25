import { useMemo, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";

interface CodeBlockProps {
  code: string;
  language?: string;
  highlightQuery?: string;
}

function escapeRegExp(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderHighlightedCode(code: string, highlightQuery?: string) {
  const cleanQuery = highlightQuery?.trim() ?? "";
  if (!cleanQuery) return code;
  const regex = new RegExp(`(${escapeRegExp(cleanQuery)})`, "gi");
  return code.split(regex).map((part, idx) =>
    part.toLowerCase() === cleanQuery.toLowerCase() ? (
      <mark key={idx} className="rounded-xs bg-amber-400/45 text-inherit px-0.5">
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function CodeBlock({ code, language, highlightQuery }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const label = language?.trim() ? language.trim().toUpperCase() : "CODE";
  const content = useMemo(
    () => renderHighlightedCode(code, highlightQuery),
    [code, highlightQuery]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_500);
    } catch {
      toast.error("Could not copy code");
    }
  };

  return (
    <div className="my-1.5 w-full min-w-0 max-w-full overflow-hidden rounded-lg border border-white/12 bg-zinc-950/92 text-zinc-100 shadow-inner">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-semibold tracking-wider text-zinc-300">
        <span className="truncate">{label}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 transition-colors hover:bg-white/12 cursor-pointer"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <CheckIcon className="size-3 text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <CopyIcon className="size-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="w-full max-w-full overflow-x-auto px-3 py-2.5 text-[12.5px] leading-relaxed font-mono whitespace-pre">
        <code>{content}</code>
      </pre>
    </div>
  );
}
