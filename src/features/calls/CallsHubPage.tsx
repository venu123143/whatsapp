import { useEffect, useMemo, useState } from "react";
import {
  ClockIcon,
  HistoryIcon,
  Loader2Icon,
  LockIcon,
  PhoneCallIcon,
  PlusCircleIcon,
  RadioIcon,
  VideoIcon,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/EmptyState";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChatListSkeleton } from "@/features/chat/components/ChatListSkeleton";
import { useActionStatus } from "@/hooks/useActionStatus";
import { formatSidebarTimestamp } from "@/lib/utils/date";
import { formatDisplayName } from "@/lib/utils/phone";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  createCallThunk,
  fetchCallsHistoryThunk,
  fetchLiveCallsThunk,
} from "@/store/slices/callsSlice";
import type { CallParticipant, CallRecord } from "@/types/models";

function ParticipantAvatarStack({ users }: { users: CallParticipant[] }) {
  if (!users || users.length === 0) return null;
  const visible = users.slice(0, 4);
  const overflow = users.length - visible.length;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((u) => (
        <UserAvatar
          key={u._id}
          src={u.profile}
          name={formatDisplayName(u.name, u.mobile)}
          size="xs"
          className="ring-2 ring-card rounded-full"
        />
      ))}
      {overflow > 0 && (
        <span className="flex size-6 items-center justify-center rounded-full bg-muted text-[10px] font-bold ring-2 ring-card">
          +{overflow}
        </span>
      )}
    </div>
  );
}

export function CallsHubPage() {
  const dispatch = useAppDispatch();
  const { liveCalls, recentCalls } = useAppSelector((s) => s.calls);

  const { isLoading: isLiveLoading } = useActionStatus(fetchLiveCallsThunk);
  const { isLoading: isHistoryLoading } = useActionStatus(
    fetchCallsHistoryThunk
  );
  const { isLoading: isCreatingCall } = useActionStatus(createCallThunk);

  const [liveQuery, setLiveQuery] = useState("");
  const [historyQuery, setHistoryQuery] = useState("");

  // Create Call Form State
  const [title, setTitle] = useState("");
  const [callType, setCallType] = useState<"video" | "audio">("video");
  const [requirePin, setRequirePin] = useState(false);
  const [pinCode, setPinCode] = useState("");

  // Join Protected Call PIN Dialog
  const [joiningCall, setJoiningCall] = useState<CallRecord | null>(null);
  const [joinPinInput, setJoinPinInput] = useState("");

  useEffect(() => {
    void dispatch(fetchLiveCallsThunk());
    void dispatch(fetchCallsHistoryThunk());
  }, [dispatch]);

  const filteredLive = useMemo(() => {
    const q = liveQuery.trim().toLowerCase();
    if (!q) return liveCalls;
    return liveCalls.filter(
      (c) =>
        c.title?.toLowerCase().includes(q) ||
        c.createdBy?.name?.toLowerCase().includes(q) ||
        c.createdBy?.mobile?.toLowerCase().includes(q)
    );
  }, [liveCalls, liveQuery]);

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return recentCalls;
    return recentCalls.filter(
      (c) =>
        c.title?.toLowerCase().includes(q) ||
        c.createdBy?.name?.toLowerCase().includes(q) ||
        c.createdBy?.mobile?.toLowerCase().includes(q)
    );
  }, [recentCalls, historyQuery]);

  const handleCreateCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requirePin && pinCode.length !== 4) {
      toast.error("Please enter a 4-digit PIN code");
      return;
    }

    try {
      await dispatch(
        createCallThunk({
          title: title.trim() || undefined,
          callType,
          pin: requirePin ? pinCode : undefined,
        })
      ).unwrap();
      setTitle("");
      setPinCode("");
      setRequirePin(false);
      void dispatch(fetchLiveCallsThunk());
    } catch {
      // Handled globally by apiToastMiddleware
    }
  };

  const handleJoinRoomClick = (call: CallRecord) => {
    if (call.pin) {
      setJoiningCall(call);
      setJoinPinInput("");
      return;
    }
    toast.success(
      `Joined "${call.title || formatDisplayName(call.createdBy?.name, call.createdBy?.mobile)}'s Call"`
    );
  };

  const handleVerifyPinAndJoin = () => {
    if (!joiningCall) return;
    if (joinPinInput === joiningCall.pin) {
      toast.success(`PIN verified — connecting to ${joiningCall.title || "call"}`);
      setJoiningCall(null);
    } else {
      toast.error("Incorrect 4-digit PIN");
    }
  };

  const renderLiveCallsPane = () => (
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
          value={liveQuery}
          onChange={setLiveQuery}
          placeholder="Search live calls..."
        />
      </div>

      <ScrollArea className="flex-1">
        {isLiveLoading && liveCalls.length === 0 ? (
          <ChatListSkeleton rows={5} />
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
                      onClick={() => handleJoinRoomClick(call)}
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
                    <span>
                      {(call.joinedUsers?.length ?? 0) + 1} active
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );

  const renderCreateCallPane = () => (
    <div className="flex h-full items-center justify-center chat-wallpaper p-4 sm:p-8 overflow-y-auto">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <PlusCircleIcon className="size-5" />
            </div>
            <div>
              <CardTitle>Start a Call Room</CardTitle>
              <CardDescription>
                Launch an open or PIN-protected live call session.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form
            id="create-call-form"
            onSubmit={(e) => void handleCreateCall(e)}
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="call-title">Room Title (Optional)</Label>
              <Input
                id="call-title"
                value={title}
                onChange={(e) => setTitle(e.target.value.slice(0, 80))}
                placeholder="e.g. Evening Catch-up or Standup"
              />
            </div>

            <div className="space-y-2">
              <Label>Call Mode</Label>
              <Tabs
                value={callType}
                onValueChange={(v) => setCallType(v as "video" | "audio")}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="video" className="gap-1.5">
                    <VideoIcon className="size-3.5" />
                    Video Call
                  </TabsTrigger>
                  <TabsTrigger value="audio" className="gap-1.5">
                    <PhoneCallIcon className="size-3.5" />
                    Voice Call
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="flex items-center justify-between rounded-xl border bg-muted/40 p-3.5">
              <div className="space-y-0.5">
                <Label htmlFor="pin-switch" className="cursor-pointer">
                  Protect with 4-digit PIN
                </Label>
                <p className="text-xs text-muted-foreground">
                  Only contacts with the PIN can join
                </p>
              </div>
              <Switch
                id="pin-switch"
                checked={requirePin}
                onCheckedChange={(checked) => {
                  setRequirePin(checked);
                  if (!checked) setPinCode("");
                }}
              />
            </div>

            {requirePin && (
              <div className="flex flex-col items-center gap-2 pt-1 animate-in fade-in-0 duration-150">
                <Label className="text-xs text-muted-foreground">
                  Set 4-Digit Room PIN
                </Label>
                <InputOTP
                  maxLength={4}
                  value={pinCode}
                  onChange={(val) =>
                    setPinCode(val.replace(/\D/g, "").slice(0, 4))
                  }
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                  </InputOTPGroup>
                </InputOTP>
              </div>
            )}
          </form>
        </CardContent>

        <CardFooter>
          <Button
            type="submit"
            form="create-call-form"
            size="lg"
            className="w-full"
            disabled={isCreatingCall}
          >
            {isCreatingCall ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                Creating Room...
              </>
            ) : (
              <>
                <VideoIcon className="size-4" />
                Launch Call Room
              </>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );

  const renderHistoryPane = () => (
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
          value={historyQuery}
          onChange={setHistoryQuery}
          placeholder="Search call history..."
        />
      </div>

      <ScrollArea className="flex-1">
        {isHistoryLoading && recentCalls.length === 0 ? (
          <ChatListSkeleton rows={6} />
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

  return (
    <div className="h-full w-full overflow-hidden pb-16 md:pb-0">
      {/* Desktop 3-Column Layout */}
      <div className="hidden lg:grid lg:grid-cols-12 h-full w-full">
        <div className="lg:col-span-3 h-full overflow-hidden">
          {renderLiveCallsPane()}
        </div>
        <div className="lg:col-span-6 h-full overflow-hidden">
          {renderCreateCallPane()}
        </div>
        <div className="lg:col-span-3 h-full overflow-hidden">
          {renderHistoryPane()}
        </div>
      </div>

      {/* Mobile & Tablet Tabbed Layout */}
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
            {renderLiveCallsPane()}
          </TabsContent>
          <TabsContent value="create" className="flex-1 overflow-hidden">
            {renderCreateCallPane()}
          </TabsContent>
          <TabsContent value="history" className="flex-1 overflow-hidden">
            {renderHistoryPane()}
          </TabsContent>
        </Tabs>
      </div>

      {/* Protected Call PIN Dialog */}
      <Dialog
        open={Boolean(joiningCall)}
        onOpenChange={(open) => {
          if (!open) setJoiningCall(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Enter Room PIN</DialogTitle>
            <DialogDescription>
              This call room is protected. Enter the 4-digit PIN shared by the
              host.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-3">
            <InputOTP
              maxLength={4}
              value={joinPinInput}
              onChange={(val) =>
                setJoinPinInput(val.replace(/\D/g, "").slice(0, 4))
              }
              autoFocus
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
              </InputOTPGroup>
            </InputOTP>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setJoiningCall(null)}>
              Cancel
            </Button>
            <Button
              disabled={joinPinInput.length !== 4}
              onClick={handleVerifyPinAndJoin}
            >
              Verify & Join
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default CallsHubPage;
