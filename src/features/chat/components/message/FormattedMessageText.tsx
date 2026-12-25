import { useMemo, type ReactNode } from "react";
import { CodeBlock } from "@/features/chat/components/message/CodeBlock";
import {
  parseMessageBlocks,
  type InlineMessageToken,
} from "@/features/chat/utils/messageParser";
import { cn } from "@/lib/utils/cn";

interface FormattedMessageTextProps {
  text: string;
  highlightQuery?: string;
  className?: string;
}

function renderInlineTokens(tokens: InlineMessageToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case "bold":
        return (
          <strong key={key} className="font-bold">
            {renderInlineTokens(token.children, key)}
          </strong>
        );
      case "italic":
        return (
          <em key={key} className="italic">
            {renderInlineTokens(token.children, key)}
          </em>
        );
      case "strike":
        return (
          <del key={key} className="line-through opacity-85">
            {renderInlineTokens(token.children, key)}
          </del>
        );
      case "inlineCode":
        return (
          <code
            key={key}
            className="rounded bg-black/15 dark:bg-white/12 px-1.5 py-0.5 font-mono text-[0.87em] break-all"
          >
            {token.value}
          </code>
        );
      case "link":
        return (
          <a
            key={key}
            href={token.value}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-current/60 underline-offset-2 hover:opacity-80 break-all font-medium"
          >
            {token.value}
          </a>
        );
      case "highlight":
        return (
          <mark
            key={key}
            className="rounded-xs bg-amber-400/50 text-inherit px-0.5"
          >
            {token.value}
          </mark>
        );
      case "text":
      default:
        return <span key={key}>{token.value}</span>;
    }
  });
}

export function FormattedMessageText({
  text,
  highlightQuery,
  className,
}: FormattedMessageTextProps) {
  const blocks = useMemo(
    () => parseMessageBlocks(text, highlightQuery),
    [text, highlightQuery]
  );

  const hasCodeBlock = blocks.some((block) => block.type === "codeBlock");

  if (!hasCodeBlock) {
    return (
      <p className={className}>
        {blocks.map((block, idx) =>
          block.type === "inline" ? renderInlineTokens(block.children, `b${idx}`) : null
        )}
      </p>
    );
  }

  return (
    <div className={cn("min-w-0 max-w-full space-y-1", className)}>
      {blocks.map((block, idx) => {
        if (block.type === "codeBlock") {
          return (
            <CodeBlock
              key={`cb-${idx}`}
              code={block.value}
              language={block.language}
              highlightQuery={highlightQuery}
            />
          );
        }
        return (
          <p key={`p-${idx}`} className="whitespace-pre-wrap break-words leading-relaxed">
            {renderInlineTokens(block.children, `b${idx}`)}
          </p>
        );
      })}
    </div>
  );
}
