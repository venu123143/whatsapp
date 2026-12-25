import { CHAT_FILTER_TABS } from "@/features/chat/constants/chat.constants";
import { cn } from "@/lib/utils/cn";
import type { ChatFilterTab } from "@/store/slices/chatSlice";

interface ChatFilterTabsProps {
  activeTab: ChatFilterTab;
  unreadCount: number;
  onTabChange: (tab: ChatFilterTab) => void;
}

export function ChatFilterTabs({
  activeTab,
  unreadCount,
  onTabChange,
}: ChatFilterTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter conversations"
      className="flex items-center gap-2 overflow-x-auto no-scrollbar"
    >
      {CHAT_FILTER_TABS.map((tab) => {
        const isActive = activeTab === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onTabChange(tab.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-primary/15 text-primary font-semibold"
                : "bg-muted/75 text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <span>{tab.label}</span>
            {tab.value === "unread" && unreadCount > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.25 text-[10px] font-bold leading-none tabular-nums",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary/15 text-primary"
                )}
              >
                {unreadCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
