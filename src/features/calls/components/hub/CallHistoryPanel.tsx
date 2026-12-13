import { useMemo, useState } from "react";
import { ClockIcon, HistoryIcon } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ListSkeleton } from "@/components/shared/ListSkeleton";
import { SearchInput } from "@/components/shared/SearchInput";
import { UserAvatar } from "@/components/shared/UserAvatar";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CALLS_CONFIG } from "@/features/calls/constants/calls.constants";
import { formatSidebarTimestamp } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import type { CallRecord } from "@/types/models";

interface CallHistoryPanelProps {
  recentCalls: CallRecord[];
  isLoading: boolean;
}

export function CallHistoryPanel({
  recentCalls,
  isLoading,
}: CallHistoryPanelProps) {
  const [query, setQuery] = useState("");

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recentCalls;
    return recentCalls.filter(
      (c) =>
        c.title?.toLowerCase().includes(q) ||
        c.createdBy?.name?.toLowerCase().includes(q) ||
        c.createdBy?.mobile?.toLowerCase().includes(q)
    );
  }, [recentCalls, query]);

  return (
    <div className="flex h-full flex-col bg-sidebar border-l">
      <div className="p-4 border-b bg-sidebar-header space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HistoryIcon className="size-4 text-primary" />
            <h2 className="font-display text-base font-bold">Recent Calls</h2>
          </div>
          <Badge variant="secondary">{recentCalls.length}</Badge>
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search call history..."
        />
      </div>

      <ScrollArea className="flex-1">
        {isLoading && recentCalls.length === 0 ? (
          <ListSkeleton rows={CALLS_CONFIG.HISTORY_SKELETON_ROWS} />
        ) : filteredHistory.length === 0 ? (
          <EmptyState
            icon={<ClockIcon className="size-6" />}
            title="No call history"
            description="Your past voice and video call sessions will appear here."
          />
        ) : (
          <Accordion type="single" collapsible className="px-2">
            {filteredHistory.map((call) => {
              const hostName = formatDisplayName(
                call.createdBy?.name,
                call.createdBy?.mobile
              );
              return (
                <AccordionItem key={call._id} value={call._id}>
                  <AccordionTrigger>
                    <div className="flex flex-1 items-center justify-between gap-2 pr-2 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <UserAvatar
                          src={call.createdBy?.profile}
                          name={hostName}
                          size="sm"
                        />
                        <div className="min-w-0 text-left">
                          <p className="truncate text-sm font-medium">
                            {call.title || hostName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {call.callDuration ?? 0} min ·{" "}
                            {call.callType || "video"}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {formatSidebarTimestamp(call.createdAt)}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2 rounded-xl bg-muted/40 p-3">
                      <p className="text-xs font-medium text-muted-foreground">
                        Participants ({call.joinedUsers?.length ?? 0})
                      </p>
                      {(call.joinedUsers?.length ?? 0) === 0 ? (
                        <p className="text-xs text-muted-foreground italic">
                          No additional participants recorded.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {call.joinedUsers.map((u) => (
                            <Badge
                              key={u._id}
                              variant="outline"
                              className="gap-1.5"
                            >
                              <UserAvatar
                                src={u.profile}
                                name={u.name || u.mobile}
                                size="xs"
                              />
                              {formatDisplayName(u.name, u.mobile)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
      </ScrollArea>
    </div>
  );
}
