import { EraserIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

const DESTRUCTIVE_GHOST_CLASSNAME =
  "w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10";

interface ConversationActionsCardProps {
  onClearMessages: () => void;
  onCloseConversation: () => void;
}

export function ConversationActionsCard({
  onClearMessages,
  onCloseConversation,
}: ConversationActionsCardProps) {
  return (
    <div className="rounded-2xl border bg-card p-2 space-y-1">
      <Button type="button" variant="ghost" className={DESTRUCTIVE_GHOST_CLASSNAME} onClick={onClearMessages}>
        <EraserIcon className="size-4" />
        Clear Messages in View
      </Button>
      <Button type="button" variant="ghost" className={DESTRUCTIVE_GHOST_CLASSNAME} onClick={onCloseConversation}>
        <Trash2Icon className="size-4" />
        Close Conversation
      </Button>
    </div>
  );
}
