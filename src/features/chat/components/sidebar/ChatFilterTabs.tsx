import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CHAT_FILTER_TABS } from "@/features/chat/constants/chat.constants";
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
    <Tabs
      value={activeTab}
      onValueChange={(val) => onTabChange(val as ChatFilterTab)}
    >
      <TabsList className="w-full grid grid-cols-3 h-8">
        {CHAT_FILTER_TABS.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value} className="text-xs gap-1">
            {tab.label}
            {tab.value === "unread" && unreadCount > 0 && (
              <span className="rounded-full bg-primary/20 text-primary px-1.5 text-[10px] font-bold">
                {unreadCount}
              </span>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
