import { UsersIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface NewGroupShortcutProps {
  contactCount: number;
  onClick: () => void;
}

export function NewGroupShortcut({ contactCount, onClick }: NewGroupShortcutProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-xl border bg-primary/8 hover:bg-primary/14 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <UsersIcon className="size-5" />
        </div>
        <div>
          <p className="text-sm font-semibold">New Group</p>
          <p className="text-xs text-muted-foreground">Collaborate with multiple contacts</p>
        </div>
      </div>
      <Badge variant="emerald">{contactCount}</Badge>
    </button>
  );
}
