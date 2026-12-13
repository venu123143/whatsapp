import { useEffect, useState } from "react";
import { z } from "zod";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  Loader2Icon,
  LockIcon,
  MessageSquareTextIcon,
  MoonIcon,
  PhoneIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SunIcon,
  VideoIcon,
} from "lucide-react";
import { useTheme } from "@/app/providers/ThemeProvider";
import { IconButton } from "@/components/shared/IconButton";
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
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { useActionStatus } from "@/hooks/useActionStatus";
import { useAppDispatch } from "@/store";
import { sendOtpThunk, verifyOtpThunk } from "@/store/slices/authSlice";

const mobileSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

const otpSchema = z
  .string()
  .regex(/^\d{6}$/, "Please enter all 6 digits of your verification code");

const FEATURES = [
  {
    icon: LockIcon,
    title: "HttpOnly Token Rotation",
    desc: "45-day rolling session security with zero tokens exposed to JavaScript.",
  },
  {
    icon: VideoIcon,
    title: "HD Peer-to-Peer Video",
    desc: "Low-latency WebRTC video & voice calling with live DataChannel chat.",
  },
  {
    icon: SparklesIcon,
    title: "Voice Notes & Media",
    desc: "Interactive audio waveforms, instant image sharing, and group rooms.",
  },
];

export function LoginPage() {
  const dispatch = useAppDispatch();
  const { resolvedTheme, toggleTheme } = useTheme();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [mobile, setMobile] = useState("");
  const [otpValue, setOtpValue] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const { isLoading: isSendingOtp } = useActionStatus(sendOtpThunk);
  const { isLoading: isVerifyingOtp } = useActionStatus(verifyOtpThunk);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const parsed = mobileSchema.safeParse(mobile);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Invalid mobile number");
      return;
    }
    setValidationError(null);
    try {
      await dispatch(sendOtpThunk(parsed.data)).unwrap();
      setStep("otp");
      setOtpValue("");
      setResendCooldown(30);
    } catch {
      // Global apiToastMiddleware surfaces the error toast
    }
  };

  const submitOtpCode = async (code: string) => {
    const parsed = otpSchema.safeParse(code);
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Invalid OTP");
      return;
    }
    setValidationError(null);
    try {
      await dispatch(verifyOtpThunk(code.split(""))).unwrap();
    } catch {
      // Keep OTP step open on wrong code so user can retry
    }
  };

  const handleOtpChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, "").slice(0, 6);
    setOtpValue(digitsOnly);
    if (validationError) setValidationError(null);
    if (digitsOnly.length === 6) {
      void submitOtpCode(digitsOnly);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-y-auto bg-background grid lg:grid-cols-12">
      {/* Top-right Theme Switcher */}
      <div className="fixed top-4 right-4 z-30">
        <IconButton
          tooltip={
            resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"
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

      {/* Left Brand Showcase (Desktop) */}
      <section className="hidden lg:flex lg:col-span-7 relative flex-col justify-between overflow-hidden border-r bg-sidebar p-12 xl:p-16">
        <div className="pointer-events-none absolute -top-32 -left-32 size-[440px] rounded-full bg-primary/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 size-[380px] rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
            <MessageSquareTextIcon className="size-6" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight">
              WhatsApp Web
            </span>
            <Badge variant="emerald" className="ml-2.5">
              v2.0
            </Badge>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-8 my-auto py-8">
          <div className="space-y-4">
            <Badge variant="outline" className="gap-1.5 py-1 px-3">
              <ShieldCheckIcon className="size-3.5 text-primary" />
              Fast, Private & Responsive Across Every Device
            </Badge>
            <h1 className="font-display text-4xl xl:text-5xl font-bold tracking-tight leading-[1.12]">
              Connect effortlessly with messages, voice & HD video.
            </h1>
            <p className="text-muted-foreground text-base leading-relaxed">
              Sign in with your mobile number to synchronize conversations, groups,
              voice notes, and live calls seamlessly across desktop, tablet, and phone.
            </p>
          </div>

          <div className="grid gap-4">
            {FEATURES.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-4 rounded-2xl border bg-card/60 backdrop-blur-xs p-4 shadow-2xs"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <item.icon className="size-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{item.title}</h3>
                  <p className="text-muted-foreground text-xs mt-0.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2Icon className="size-4 text-primary" />
          <span>Protected with end-to-end session rotation</span>
        </div>
      </section>

      {/* Right Interactive Auth Card */}
      <main className="lg:col-span-5 flex flex-col items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Brand Header */}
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
              <>
                <CardHeader className="space-y-1">
                  <CardTitle className="text-xl font-bold">
                    Sign in with mobile
                  </CardTitle>
                  <CardDescription>
                    We&apos;ll send a 6-digit verification code via SMS to confirm your
                    number.
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form
                    id="otp-phone-form"
                    onSubmit={(e) => void handleRequestOtp(e)}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="mobile-input">Mobile Number</Label>
                      <div className="flex items-center gap-2">
                        <div className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg border bg-muted/60 px-3 text-sm font-medium text-foreground">
                          <PhoneIcon className="size-3.5 text-primary" />
                          <span>+91</span>
                        </div>
                        <Input
                          id="mobile-input"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          maxLength={10}
                          placeholder="98765 43210"
                          value={mobile}
                          aria-invalid={Boolean(validationError)}
                          onChange={(e) => {
                            const clean = e.target.value.replace(/\D/g, "").slice(0, 10);
                            setMobile(clean);
                            if (validationError) setValidationError(null);
                          }}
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
                    disabled={isSendingOtp || mobile.length !== 10}
                  >
                    {isSendingOtp ? (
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
            ) : (
              <>
                <CardHeader className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="-ml-2 text-muted-foreground"
                      onClick={() => {
                        setStep("phone");
                        setOtpValue("");
                        setValidationError(null);
                      }}
                    >
                      <ArrowLeftIcon className="size-4" />
                      Change number
                    </Button>
                    <Badge variant="secondary">+91 {mobile}</Badge>
                  </div>
                  <CardTitle className="text-xl font-bold pt-2">
                    Enter 6-digit code
                  </CardTitle>
                  <CardDescription>
                    Enter the verification code sent to{" "}
                    <span className="text-foreground font-medium">+91 {mobile}</span>.
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form
                    id="otp-verify-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitOtpCode(otpValue);
                    }}
                    className="flex flex-col items-center gap-4"
                  >
                    <InputOTP
                      maxLength={6}
                      value={otpValue}
                      onChange={handleOtpChange}
                      disabled={isVerifyingOtp}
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
                    disabled={isVerifyingOtp || otpValue.length !== 6}
                  >
                    {isVerifyingOtp ? (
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
                    disabled={resendCooldown > 0 || isSendingOtp}
                    onClick={() => void handleRequestOtp()}
                    className="text-xs text-muted-foreground"
                  >
                    <RefreshCwIcon className="size-3.5" />
                    {resendCooldown > 0
                      ? `Resend code in ${resendCooldown}s`
                      : "Resend verification code"}
                  </Button>
                </CardFooter>
              </>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
