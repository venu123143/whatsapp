import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center px-6 py-12 gap-3 max-w-sm mx-auto",
        className
      )}
    >
      <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/12 text-primary shadow-2xs">
        {icon}
      </div>
      <div className="space-y-1">
        <h3 className="font-semibold text-base text-foreground">{title}</h3>
        {description && (
          <p className="text-muted-foreground text-xs leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm" className="mt-2 rounded-full px-5">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
