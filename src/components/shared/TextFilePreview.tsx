import { useEffect, useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon, ExternalLinkIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { CodeBlock } from "@/features/chat/components/message/CodeBlock";
import { FormattedMessageText } from "@/features/chat/components/message/FormattedMessageText";
import { cn } from "@/lib/utils/cn";

const MAX_PREVIEW_CHARS = 200_000;

interface TextFilePreviewProps {
  url: string;
  fileName?: string;
  isMarkdown?: boolean;
  fullHeight?: boolean;
  className?: string;
}

function renderMarkdownBlocks(content: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const fenceRegex = /```([a-zA-Z0-9_+#.-]*)[ \t]*\r?\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  const pushProse = (prose: string) => {
    const lines = prose.split(/\r?\n/);
    let listItems: { ordered: boolean; items: string[] } | null = null;

    const flushList = () => {
      if (!listItems) return;
      const ListTag = listItems.ordered ? "ol" : "ul";
      nodes.push(
        <ListTag
          key={`list-${keyCounter++}`}
          className={cn(
            "my-1.5 space-y-0.5 pl-5 text-[13px] leading-relaxed",
            listItems.ordered ? "list-decimal" : "list-disc"
          )}
        >
          {listItems.items.map((item, idx) => (
            <li key={idx}>
              <FormattedMessageText text={item} />
            </li>
          ))}
        </ListTag>
      );
      listItems = null;
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        flushList();
        continue;
      }

      const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
      if (headingMatch) {
        flushList();
        const level = headingMatch[1].length;
        const sizeClass =
          level === 1
            ? "text-base font-bold mt-2 mb-1 pb-1 border-b border-border/60"
            : level === 2
            ? "text-[15px] font-semibold mt-2 mb-0.5"
            : "text-sm font-semibold mt-1.5";
        nodes.push(
          <div key={`h-${keyCounter++}`} className={sizeClass}>
            <FormattedMessageText text={headingMatch[2]} />
          </div>
        );
        continue;
      }

      if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
        flushList();
        nodes.push(<hr key={`hr-${keyCounter++}`} className="my-2 border-border/60" />);
        continue;
      }

      const quoteMatch = /^>\s?(.*)$/.exec(trimmed);
      if (quoteMatch) {
        flushList();
        nodes.push(
          <blockquote
            key={`bq-${keyCounter++}`}
            className="my-1.5 border-l-2 border-primary/50 pl-3 text-[13px] italic opacity-85"
          >
            <FormattedMessageText text={quoteMatch[1]} />
          </blockquote>
        );
        continue;
      }

      const ulMatch = /^[-*+]\s+(.+)$/.exec(trimmed);
      if (ulMatch) {
        if (!listItems || listItems.ordered) {
          flushList();
          listItems = { ordered: false, items: [] };
        }
        listItems.items.push(ulMatch[1]);
        continue;
      }

      const olMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
      if (olMatch) {
        if (!listItems || !listItems.ordered) {
          flushList();
          listItems = { ordered: true, items: [] };
        }
        listItems.items.push(olMatch[1]);
        continue;
      }

      flushList();
      nodes.push(
        <FormattedMessageText
          key={`p-${keyCounter++}`}
          text={line}
          className="my-0.5 whitespace-pre-wrap break-words text-[13px] leading-relaxed"
        />
      );
    }

    flushList();
  };

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      pushProse(content.slice(lastIndex, match.index));
    }
    const language = (match[1] ?? "").trim().toLowerCase();
    const code = (match[2] ?? "").replace(/^\r?\n/, "").replace(/\r?\n$/, "");
    nodes.push(<CodeBlock key={`cb-${keyCounter++}`} code={code} language={language} />);
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    pushProse(content.slice(lastIndex));
  }

  return nodes;
}

/**
 * Reusable inline & full-screen previewer for plain text (`.txt`, `.log`)
 * and Markdown/README (`.md`, `.markdown`, `README`) files. Works for both
 * ephemeral `blob:` URLs (before sending) and remote CDN URLs (after sending).
 */
export function TextFilePreview({
  url,
  fileName,
  isMarkdown = false,
  fullHeight = false,
  className,
}: TextFilePreviewProps) {
  const [content, setContent] = useState<string>("");
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"rendered" | "raw">(isMarkdown ? "rendered" : "raw");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setViewMode(isMarkdown ? "rendered" : "raw");
  }, [isMarkdown, url]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setTruncated(false);

    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (text.length > MAX_PREVIEW_CHARS) {
          setContent(text.slice(0, MAX_PREVIEW_CHARS));
          setTruncated(true);
        } else {
          setContent(text);
        }
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError("Unable to load inline preview (CORS or network error).");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [url]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_500);
    } catch {
      toast.error("Could not copy content");
    }
  };

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden bg-card text-card-foreground",
        fullHeight ? "size-full" : "h-[280px] sm:h-[320px] w-full",
        className
      )}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b bg-muted/50 px-3 py-1.5 text-[11px]">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium text-muted-foreground">
            {fileName || (isMarkdown ? "Markdown" : "Text file")}
          </span>
          {isMarkdown && !loading && !error && (
            <div className="inline-flex rounded-md border bg-background p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setViewMode("rendered")}
                className={cn(
                  "rounded px-1.5 py-0.5 font-medium transition-colors cursor-pointer",
                  viewMode === "rendered" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Rendered
              </button>
              <button
                type="button"
                onClick={() => setViewMode("raw")}
                className={cn(
                  "rounded px-1.5 py-0.5 font-medium transition-colors cursor-pointer",
                  viewMode === "raw" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Raw
              </button>
            </div>
          )}
        </div>

        {!loading && !error && (
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
          >
            {copied ? (
              <>
                <CheckIcon className="size-3 text-emerald-500" />
                Copied
              </>
            ) : (
              <>
                <CopyIcon className="size-3" />
                Copy
              </>
            )}
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
        {loading ? (
          <div className="flex h-full items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin text-primary" />
            Loading preview...
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <p className="text-xs text-muted-foreground">{error}</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
            >
              <ExternalLinkIcon className="size-3.5" />
              Open file
            </a>
          </div>
        ) : !content ? (
          <p className="text-xs italic text-muted-foreground">(Empty file)</p>
        ) : isMarkdown && viewMode === "rendered" ? (
          <div className="space-y-1 text-left">
            {renderMarkdownBlocks(content)}
            {truncated && (
              <p className="mt-3 text-[11px] italic text-muted-foreground">
                Preview truncated to first 200,000 characters. Download to view full file.
              </p>
            )}
          </div>
        ) : (
          <div className="text-left">
            <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-foreground">
              {content}
            </pre>
            {truncated && (
              <p className="mt-3 text-[11px] italic text-muted-foreground">
                Preview truncated to first 200,000 characters. Download to view full file.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
