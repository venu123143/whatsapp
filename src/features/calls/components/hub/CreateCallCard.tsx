import { useState } from "react";
import {
  Loader2Icon,
  PhoneCallIcon,
  PlusCircleIcon,
  VideoIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CALLS_CONFIG } from "@/features/calls/constants/calls.constants";
import { useActionStatus } from "@/hooks/useActionStatus";
import { useAppDispatch } from "@/store";
import {
  createCallThunk,
  fetchLiveCallsThunk,
} from "@/store/slices/callsSlice";

export function CreateCallCard() {
  const dispatch = useAppDispatch();
  const { isLoading: isCreatingCall } = useActionStatus(createCallThunk);

  const [title, setTitle] = useState("");
  const [callType, setCallType] = useState<"video" | "audio">("video");
  const [requirePin, setRequirePin] = useState(false);
  const [pinCode, setPinCode] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requirePin && pinCode.length !== CALLS_CONFIG.PIN_LENGTH) {
      toast.error(`Please enter a ${CALLS_CONFIG.PIN_LENGTH}-digit PIN code`);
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

  return (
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
            onSubmit={(e) => void handleSubmit(e)}
            className="space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="call-title">Room Title (Optional)</Label>
              <Input
                id="call-title"
                value={title}
                onChange={(e) =>
                  setTitle(
                    e.target.value.slice(0, CALLS_CONFIG.MAX_TITLE_LENGTH)
                  )
                }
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
                  Protect with {CALLS_CONFIG.PIN_LENGTH}-digit PIN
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
                  Set {CALLS_CONFIG.PIN_LENGTH}-Digit Room PIN
                </Label>
                <InputOTP
                  maxLength={CALLS_CONFIG.PIN_LENGTH}
                  value={pinCode}
                  onChange={(val) =>
                    setPinCode(
                      val.replace(/\D/g, "").slice(0, CALLS_CONFIG.PIN_LENGTH)
                    )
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
}
