import type { ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { UI_DEFAULTS } from "@/lib/constants/ui.constants";
import { cn } from "@/lib/utils/cn";

interface AppSideSheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  side?: "left" | "right";
  /** Rendered before the title, e.g. a back button for multi-step sheets. */
  headerLeading?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Standard slide-over shell shared by every global sheet (profile, new chat, groups, info). */
export function AppSideSheet({
  open,
  onClose,
  title,
  description,
  side = "left",
  headerLeading,
  className,
  children,
}: AppSideSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent side={side} className={cn(UI_DEFAULTS.SIDE_SHEET_CLASSNAME, className)}>
        <SheetHeader className="px-4 py-4">
          <div className="flex items-center gap-2">
            {headerLeading}
            <div className="min-w-0">
              <SheetTitle>{title}</SheetTitle>
              {description && <SheetDescription>{description}</SheetDescription>}
            </div>
          </div>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}
