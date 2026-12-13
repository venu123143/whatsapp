import { MessageSquareTextIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "@/app/providers/ThemeProvider";
import { IconButton } from "@/components/shared/IconButton";
import { Card } from "@/components/ui/card";
import { AuthBrandShowcase } from "@/features/auth/components/AuthBrandShowcase";
import { OtpVerifyStep } from "@/features/auth/components/OtpVerifyStep";
import { PhoneSignInStep } from "@/features/auth/components/PhoneSignInStep";
import { useOtpAuthFlow } from "@/features/auth/hooks/useOtpAuthFlow";

export function LoginPage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const {
    step,
    mobile,
    otpValue,
    validationError,
    resendCooldown,
    isSendingOtp,
    isVerifyingOtp,
    handleMobileChange,
    handleOtpChange,
    requestOtp,
    submitOtpCode,
    returnToPhoneStep,
  } = useOtpAuthFlow();

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto bg-background grid lg:grid-cols-12">
      <div className="fixed top-4 right-4 z-30">
        <IconButton
          tooltip={
            resolvedTheme === "dark"
              ? "Switch to light mode"
              : "Switch to dark mode"
          }
          variant="outline"
          onClick={toggleTheme}
        >
          {resolvedTheme === "dark" ? (
            <SunIcon className="size-4" />
          ) : (
            <MoonIcon className="size-4" />
          )}
        </IconButton>
      </div>

      <AuthBrandShowcase />

      <main className="lg:col-span-5 flex flex-col items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md space-y-6">
          <div className="flex lg:hidden flex-col items-center text-center gap-2">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
              <MessageSquareTextIcon className="size-6" />
            </div>
            <h1 className="font-display text-2xl font-bold">WhatsApp Web</h1>
            <p className="text-muted-foreground text-xs">
              Real-time messaging, voice & video calling
            </p>
          </div>

          <Card className="border-border/80 shadow-xl">
            {step === "phone" ? (
              <PhoneSignInStep
                mobile={mobile}
                validationError={validationError}
                isSending={isSendingOtp}
                onMobileChange={handleMobileChange}
                onSubmit={(e) => void requestOtp(e)}
              />
            ) : (
              <OtpVerifyStep
                mobile={mobile}
                otpValue={otpValue}
                validationError={validationError}
                resendCooldown={resendCooldown}
                isVerifying={isVerifyingOtp}
                isResending={isSendingOtp}
                onOtpChange={handleOtpChange}
                onSubmit={() => void submitOtpCode(otpValue)}
                onResend={() => void requestOtp()}
                onBack={returnToPhoneStep}
              />
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
