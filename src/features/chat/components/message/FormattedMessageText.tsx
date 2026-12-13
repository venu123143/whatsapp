import { useMemo } from "react";
import { tokenizeMessageText } from "@/features/chat/utils/messageParser";

interface FormattedMessageTextProps {
  text: string;
  highlightQuery?: string;
  className?: string;
}

export function FormattedMessageText({
  text,
  highlightQuery,
  className,
}: FormattedMessageTextProps) {
  const tokens = useMemo(
    () => tokenizeMessageText(text, highlightQuery),
    [text, highlightQuery]
  );

  return (
    <p className={className}>
      {tokens.map((token, idx) => {
        if (token.type === "link") {
          return (
            <a
              key={idx}
              href={token.value}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-current/60 underline-offset-2 hover:opacity-80 break-all font-medium"
            >
              {token.value}
            </a>
          );
        }
        if (token.type === "highlight") {
          return (
            <mark
              key={idx}
              className="rounded-xs bg-amber-400/50 text-inherit px-0.5"
            >
              {token.value}
            </mark>
          );
        }
        return <span key={idx}>{token.value}</span>;
      })}
    </p>
  );
}
