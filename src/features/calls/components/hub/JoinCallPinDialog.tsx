import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { CALLS_CONFIG } from "@/features/calls/constants/calls.constants";
import type { CallRecord } from "@/types/models";

interface JoinCallPinDialogProps {
  call: CallRecord | null;
  onClose: () => void;
}

export function JoinCallPinDialog({ call, onClose }: JoinCallPinDialogProps) {
  const [pinInput, setPinInput] = useState("");

  useEffect(() => {
    if (call) setPinInput("");
  }, [call]);

  const handleVerify = () => {
    if (!call) return;
    if (pinInput === call.pin) {
      toast.success(`PIN verified — connecting to ${call.title || "call"}`);
      onClose();
    } else {
      toast.error(`Incorrect ${CALLS_CONFIG.PIN_LENGTH}-digit PIN`);
    }
  };

  return (
    <Dialog open={Boolean(call)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Enter Room PIN</DialogTitle>
          <DialogDescription>
            This call room is protected. Enter the {CALLS_CONFIG.PIN_LENGTH}
            -digit PIN shared by the host.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-center py-3">
          <InputOTP
            maxLength={CALLS_CONFIG.PIN_LENGTH}
            value={pinInput}
            onChange={(val) =>
              setPinInput(
                val.replace(/\D/g, "").slice(0, CALLS_CONFIG.PIN_LENGTH)
              )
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
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={pinInput.length !== CALLS_CONFIG.PIN_LENGTH}
            onClick={handleVerify}
          >
            Verify & Join
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
