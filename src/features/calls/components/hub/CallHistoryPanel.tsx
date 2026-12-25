import { useMemo, useState } from "react";
import {
  ClockIcon,
  HistoryIcon,
  Loader2Icon,
  PhoneIcon,
  PhoneMissedIcon,
  PhoneOffIcon,
  VideoIcon,
} from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CALLS_CONFIG } from "@/features/calls/constants/calls.constants";
import {
  formatCallDuration,
  formatSidebarTimestamp,
} from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import type { CallRecord } from "@/types/models";

interface CallHistoryPanelProps {
  recentCalls: CallRecord[];
  totalCount?: number;
  isLoading: boolean;
  hasMore?: boolean;
  isFetchingMore?: boolean;
  onLoadMore?: () => void;
}

function getCallTypeLabel(callType?: string): string {
  return callType === "audio" || callType === "audio_call" ? "Audio" : "Video";
}

function getCallStatusMeta(status?: string): {
  label: string;
  variant: "secondary" | "destructive" | "outline" | "emerald";
  isMissed: boolean;
} {
  switch (status) {
    case "completed":
      return { label: "Completed", variant: "emerald", isMissed: false };
    case "missed":
      return { label: "Missed", variant: "destructive", isMissed: true };
    case "rejected":
      return { label: "Declined", variant: "destructive", isMissed: true };
    case "cancelled":
      return { label: "Cancelled", variant: "outline", isMissed: false };
    case "failed":
      return { label: "Failed", variant: "destructive", isMissed: true };
    default:
      return { label: status || "Ended", variant: "secondary", isMissed: false };
  }
}

export function CallHistoryPanel({
  recentCalls,
  totalCount,
  isLoading,
  hasMore = false,
  isFetchingMore = false,
  onLoadMore,
}: CallHistoryPanelProps) {
  const [query, setQuery] = useState("");

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recentCalls;
    return recentCalls.filter(
      (c) =>
        c.title?.toLowerCase().includes(q) ||
        c.createdBy?.name?.toLowerCase().includes(q) ||
        c.createdBy?.mobile?.toLowerCase().includes(q) ||
        c.status?.toLowerCase().includes(q)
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
          <Badge variant="secondary">{totalCount ?? recentCalls.length}</Badge>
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
          <div className="pb-4">
            <Accordion type="single" collapsible className="px-2">
              {filteredHistory.map((call) => {
                const hostName = formatDisplayName(
                  call.createdBy?.name,
                  call.createdBy?.mobile
                );
                const statusMeta = getCallStatusMeta(call.status);
                const isAudio =
                  call.callType === "audio" || call.callType === "audio_call";
                const StatusIcon = statusMeta.isMissed
                  ? call.status === "rejected"
                    ? PhoneOffIcon
                    : PhoneMissedIcon
                  : isAudio
                  ? PhoneIcon
                  : VideoIcon;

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
                            <p
                              className={`truncate text-sm font-medium ${
                                statusMeta.isMissed ? "text-destructive" : ""
                              }`}
                            >
                              {call.title || hostName}
                            </p>
                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                              <StatusIcon
                                className={`size-3 shrink-0 ${
                                  statusMeta.isMissed ? "text-destructive" : ""
                                }`}
                              />
                              <span>
                                {getCallTypeLabel(call.callType)} ·{" "}
                                {call.callDuration > 0
                                  ? formatCallDuration(call.callDuration)
                                  : statusMeta.label}
                              </span>
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {formatSidebarTimestamp(call.endedAt || call.createdAt)}
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-2.5 rounded-xl bg-muted/40 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant={statusMeta.variant}>
                            {statusMeta.label}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground">
                            Duration: {formatCallDuration(call.callDuration)}
                          </span>
                        </div>

                        {call.endReason && (
                          <p className="text-[11px] text-muted-foreground">
                            Reason: <span className="capitalize">{call.endReason}</span>
                          </p>
                        )}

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

            {hasMore && onLoadMore && (
              <div className="px-4 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={isFetchingMore}
                  onClick={onLoadMore}
                >
                  {isFetchingMore && (
                    <Loader2Icon className="size-3.5 animate-spin" />
                  )}
                  Load more history
                </Button>
              </div>
            )}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
