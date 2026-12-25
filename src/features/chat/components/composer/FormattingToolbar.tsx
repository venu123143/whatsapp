import {
  BoldIcon,
  Code2Icon,
  CodeIcon,
  EyeIcon,
  EyeOffIcon,
  ItalicIcon,
  StrikethroughIcon,
} from "lucide-react";
import { FORMAT_ACTIONS, type FormatActionId } from "@/features/chat/utils/textFormatting";
import { cn } from "@/lib/utils/cn";

interface FormattingToolbarProps {
  onApplyFormat: (actionId: FormatActionId) => void;
  showPreview: boolean;
  onTogglePreview: () => void;
  hasText: boolean;
  undoPasteAvailable?: boolean;
  onUndoAutoFormat?: () => void;
}

const ACTION_ICONS: Record<FormatActionId, React.ComponentType<{ className?: string }>> = {
  bold: BoldIcon,
  italic: ItalicIcon,
  strike: StrikethroughIcon,
  inlineCode: CodeIcon,
  codeBlock: Code2Icon,
};

export function FormattingToolbar({
  onApplyFormat,
  showPreview,
  onTogglePreview,
  hasText,
  undoPasteAvailable = false,
  onUndoAutoFormat,
}: FormattingToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-3 sm:px-4 py-1.5">
      <div className="flex items-center gap-0.5">
        {FORMAT_ACTIONS.map((action) => {
          const Icon = ACTION_ICONS[action.id];
          return (
            <button
              key={action.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onApplyFormat(action.id)}
              title={`${action.label} (${action.shortcutLabel})`}
              aria-label={action.label}
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <Icon className="size-3.5" />
            </button>
          );
        })}

        <span className="ml-2 hidden text-[11px] text-muted-foreground/80 sm:inline">
          *bold* · _italic_ · ~strike~ · `code` · ```block```
        </span>
      </div>

      <div className="flex items-center gap-2">
        {undoPasteAvailable && onUndoAutoFormat && (
          <button
            type="button"
            onClick={onUndoAutoFormat}
            className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300 transition-colors hover:bg-amber-500/25 cursor-pointer"
          >
            Auto-formatted as code · Undo
          </button>
        )}

        {hasText && (
          <button
            type="button"
            onClick={onTogglePreview}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
              showPreview
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {showPreview ? (
              <>
                <EyeOffIcon className="size-3" />
                Hide preview
              </>
            ) : (
              <>
                <EyeIcon className="size-3" />
                Preview
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
