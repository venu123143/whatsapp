import { formatChatDayDivider } from "@/lib/utils/date";

export function DateDividerPill({ isoDate }: { isoDate: string }) {
  return (
    <div className="sticky top-1 z-[5] flex justify-center my-2">
      <span className="rounded-lg border bg-card/90 backdrop-blur-xs px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-2xs">
        {formatChatDayDivider(isoDate)}
      </span>
    </div>
  );
}
