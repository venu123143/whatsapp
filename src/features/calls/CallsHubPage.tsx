import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CallHistoryPanel,
  CreateCallCard,
  JoinCallPinDialog,
  LiveCallsPanel,
} from "@/features/calls/components/hub";
import { useActionStatus } from "@/hooks/useActionStatus";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectLiveCalls, selectRecentCalls } from "@/store/selectors";
import {
  fetchCallsHistoryThunk,
  fetchLiveCallsThunk,
} from "@/store/slices/callsSlice";
import type { CallRecord } from "@/types/models";

export function CallsHubPage() {
  const dispatch = useAppDispatch();
  const liveCalls = useAppSelector(selectLiveCalls);
  const recentCalls = useAppSelector(selectRecentCalls);

  const { isLoading: isLiveLoading } = useActionStatus(fetchLiveCallsThunk);
  const { isLoading: isHistoryLoading } = useActionStatus(
    fetchCallsHistoryThunk
  );

  const [joiningCall, setJoiningCall] = useState<CallRecord | null>(null);

  useEffect(() => {
    void dispatch(fetchLiveCallsThunk());
    void dispatch(fetchCallsHistoryThunk());
  }, [dispatch]);

  const handleJoinCall = (call: CallRecord) => {
    if (call.pin) {
      setJoiningCall(call);
      return;
    }
    toast.success(
      `Joined "${
        call.title ||
        formatDisplayName(call.createdBy?.name, call.createdBy?.mobile)
      }'s Call"`
    );
  };

  return (
    <div className="h-full w-full overflow-hidden pb-16 md:pb-0">
      <div className="hidden lg:grid lg:grid-cols-12 h-full w-full">
        <div className="lg:col-span-3 h-full overflow-hidden">
          <LiveCallsPanel
            liveCalls={liveCalls}
            isLoading={isLiveLoading}
            onJoinCall={handleJoinCall}
          />
        </div>
        <div className="lg:col-span-6 h-full overflow-hidden">
          <CreateCallCard />
        </div>
        <div className="lg:col-span-3 h-full overflow-hidden">
          <CallHistoryPanel
            recentCalls={recentCalls}
            isLoading={isHistoryLoading}
          />
        </div>
      </div>

      <div className="flex lg:hidden h-full flex-col">
        <Tabs defaultValue="create" className="flex h-full flex-col gap-0">
          <div className="border-b bg-sidebar-header px-4 py-2.5 flex items-center justify-between">
            <h1 className="font-display text-lg font-bold">Calls Hub</h1>
            <TabsList>
              <TabsTrigger value="live">Live ({liveCalls.length})</TabsTrigger>
              <TabsTrigger value="create">New Call</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="live" className="flex-1 overflow-hidden">
            <LiveCallsPanel
              liveCalls={liveCalls}
              isLoading={isLiveLoading}
              onJoinCall={handleJoinCall}
            />
          </TabsContent>
          <TabsContent value="create" className="flex-1 overflow-hidden">
            <CreateCallCard />
          </TabsContent>
          <TabsContent value="history" className="flex-1 overflow-hidden">
            <CallHistoryPanel
              recentCalls={recentCalls}
              isLoading={isHistoryLoading}
            />
          </TabsContent>
        </Tabs>
      </div>

      <JoinCallPinDialog
        call={joiningCall}
        onClose={() => setJoiningCall(null)}
      />
    </div>
  );
}

export default CallsHubPage;
