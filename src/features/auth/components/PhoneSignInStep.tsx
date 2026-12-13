import { ArrowRightIcon, Loader2Icon, PhoneIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AUTH_CONFIG } from "@/features/auth/constants/auth.constants";

interface PhoneSignInStepProps {
  mobile: string;
  validationError: string | null;
  isSending: boolean;
  onMobileChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function PhoneSignInStep({
  mobile,
  validationError,
  isSending,
  onMobileChange,
  onSubmit,
}: PhoneSignInStepProps) {
  return (
    <>
      <CardHeader className="space-y-1">
        <CardTitle className="text-xl font-bold">Sign in with mobile</CardTitle>
        <CardDescription>
          We&apos;ll send a {AUTH_CONFIG.OTP_LENGTH}-digit verification code via
          SMS to confirm your number.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form id="otp-phone-form" onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="mobile-input">Mobile Number</Label>
            <div className="flex items-center gap-2">
              <div className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border bg-muted/60 px-3 text-sm font-medium text-foreground">
                <PhoneIcon className="size-3.5 text-primary" />
                <span>{AUTH_CONFIG.COUNTRY_CODE}</span>
              </div>
              <Input
                id="mobile-input"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={AUTH_CONFIG.MOBILE_LENGTH}
                placeholder="98765 43210"
                value={mobile}
                aria-invalid={Boolean(validationError)}
                onChange={(e) => onMobileChange(e.target.value)}
                className="h-10 text-base tracking-wide"
                autoFocus
              />
            </div>
            {validationError && (
              <p className="text-destructive text-xs font-medium">
                {validationError}
              </p>
            )}
          </div>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col gap-3">
        <Button
          type="submit"
          form="otp-phone-form"
          size="lg"
          className="w-full"
          disabled={isSending || mobile.length !== AUTH_CONFIG.MOBILE_LENGTH}
        >
          {isSending ? (
            <>
              <Loader2Icon className="size-4 animate-spin" />
              Sending verification code...
            </>
          ) : (
            <>
              Send Verification Code
              <ArrowRightIcon className="size-4" />
            </>
          )}
        </Button>
      </CardFooter>
    </>
  );
}
