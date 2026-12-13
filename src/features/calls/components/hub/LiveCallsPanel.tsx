import { useMemo, useState } from "react";
import { LockIcon, RadioIcon, VideoIcon } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { ListSkeleton } from "@/components/shared/ListSkeleton";
import { SearchInput } from "@/components/shared/SearchInput";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ParticipantAvatarStack } from "@/features/calls/components/hub/ParticipantAvatarStack";
import { CALLS_CONFIG } from "@/features/calls/constants/calls.constants";
import { formatDisplayName } from "@/lib/utils/phone";
import type { CallRecord } from "@/types/models";

interface LiveCallsPanelProps {
  liveCalls: CallRecord[];
  isLoading: boolean;
  onJoinCall: (call: CallRecord) => void;
}

export function LiveCallsPanel({
  liveCalls,
  isLoading,
  onJoinCall,
}: LiveCallsPanelProps) {
  const [query, setQuery] = useState("");

  const filteredLive = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return liveCalls;
    return liveCalls.filter(
      (c) =>
        c.title?.toLowerCase().includes(q) ||
        c.createdBy?.name?.toLowerCase().includes(q) ||
        c.createdBy?.mobile?.toLowerCase().includes(q)
    );
  }, [liveCalls, query]);

  return (
    <div className="flex h-full flex-col bg-sidebar border-r">
      <div className="p-4 border-b bg-sidebar-header space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RadioIcon className="size-4 text-emerald-500 animate-pulse" />
            <h2 className="font-display text-base font-bold">Live Rooms</h2>
          </div>
          <Badge variant="emerald">{liveCalls.length}</Badge>
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search live calls..."
        />
      </div>

      <ScrollArea className="flex-1">
        {isLoading && liveCalls.length === 0 ? (
          <ListSkeleton rows={CALLS_CONFIG.LIVE_SKELETON_ROWS} />
        ) : filteredLive.length === 0 ? (
          <EmptyState
            icon={<VideoIcon className="size-6" />}
            title="No live calls right now"
            description="Start a new call room to invite your contacts."
          />
        ) : (
          <div className="divide-y divide-border/40 p-3 space-y-2.5">
            {filteredLive.map((call) => {
              const hostName = formatDisplayName(
                call.createdBy?.name,
                call.createdBy?.mobile
              );
              return (
                <div
                  key={call._id}
                  className="rounded-2xl border bg-card p-3.5 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        src={call.createdBy?.profile}
                        name={hostName}
                        size="md"
                        isOnline
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {call.title || `${hostName}'s Room`}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          Hosted by {hostName}
                        </p>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => onJoinCall(call)}
                      className="rounded-full shrink-0"
                    >
                      {call.pin ? (
                        <LockIcon className="size-3.5" />
                      ) : (
                        <VideoIcon className="size-3.5" />
                      )}
                      Join
                    </Button>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <ParticipantAvatarStack users={call.joinedUsers ?? []} />
                    <span>{(call.joinedUsers?.length ?? 0) + 1} active</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
