import { ArrowLeftIcon, Loader2Icon, RefreshCwIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { AUTH_CONFIG } from "@/features/auth/constants/auth.constants";

interface OtpVerifyStepProps {
  mobile: string;
  otpValue: string;
  validationError: string | null;
  resendCooldown: number;
  isVerifying: boolean;
  isResending: boolean;
  onOtpChange: (value: string) => void;
  onSubmit: () => void;
  onResend: () => void;
  onBack: () => void;
}

export function OtpVerifyStep({
  mobile,
  otpValue,
  validationError,
  resendCooldown,
  isVerifying,
  isResending,
  onOtpChange,
  onSubmit,
  onResend,
  onBack,
}: OtpVerifyStepProps) {
  return (
    <>
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2 text-muted-foreground"
            onClick={onBack}
          >
            <ArrowLeftIcon className="size-4" />
            Change number
          </Button>
          <Badge variant="secondary">
            {AUTH_CONFIG.COUNTRY_CODE} {mobile}
          </Badge>
        </div>
        <CardTitle className="text-xl font-bold pt-2">
          Enter {AUTH_CONFIG.OTP_LENGTH}-digit code
        </CardTitle>
        <CardDescription>
          Enter the verification code sent to{" "}
          <span className="text-foreground font-medium">
            {AUTH_CONFIG.COUNTRY_CODE} {mobile}
          </span>
          .
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          id="otp-verify-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="flex flex-col items-center gap-4"
        >
          <InputOTP
            maxLength={AUTH_CONFIG.OTP_LENGTH}
            value={otpValue}
            onChange={onOtpChange}
            disabled={isVerifying}
            autoFocus
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} />
              <InputOTPSlot index={1} />
              <InputOTPSlot index={2} />
            </InputOTPGroup>
            <InputOTPSeparator />
            <InputOTPGroup>
              <InputOTPSlot index={3} />
              <InputOTPSlot index={4} />
              <InputOTPSlot index={5} />
            </InputOTPGroup>
          </InputOTP>

          {validationError && (
            <p className="text-destructive text-xs font-medium text-center">
              {validationError}
            </p>
          )}
        </form>
      </CardContent>

      <CardFooter className="flex flex-col gap-3">
        <Button
          type="submit"
          form="otp-verify-form"
          size="lg"
          className="w-full"
          disabled={isVerifying || otpValue.length !== AUTH_CONFIG.OTP_LENGTH}
        >
          {isVerifying ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              Verifying...
            </>
          ) : (
            "Verify & Continue"
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={resendCooldown > 0 || isResending}
          onClick={onResend}
          className="text-xs text-muted-foreground"
        >
          <RefreshCwIcon className="size-3.5" />
          {resendCooldown > 0
            ? `Resend code in ${resendCooldown}s`
            : "Resend verification code"}
        </Button>
      </CardFooter>
    </>
  );
}
