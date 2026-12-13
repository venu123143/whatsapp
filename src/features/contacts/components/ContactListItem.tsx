import type { ReactNode } from "react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { cn } from "@/lib/utils/cn";

interface ContactListItemProps {
  label: string;
  subtitle?: string;
  avatarUrl?: string;
  selected?: boolean;
  disabled?: boolean;
  /** Right-aligned slot: spinner, checkbox, badge... */
  trailing?: ReactNode;
  className?: string;
  onClick: () => void;
}

/** One clickable contact row. Shared by the new-chat directory and the group member picker. */
export function ContactListItem({
  label,
  subtitle,
  avatarUrl,
  selected = false,
  disabled = false,
  trailing,
  className,
  onClick,
}: ContactListItemProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected || undefined}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer disabled:opacity-60",
        selected ? "bg-primary/10" : "hover:bg-muted/60",
        className
      )}
    >
      <UserAvatar src={avatarUrl} name={label} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{label}</p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {trailing}
    </button>
  );
}
