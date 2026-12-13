import { useCallback, useEffect, useState } from "react";
import { AUTH_CONFIG } from "@/features/auth/constants/auth.constants";
import {
  mobileNumberSchema,
  otpCodeSchema,
} from "@/features/auth/schemas/auth.schema";
import { useActionStatus } from "@/hooks/useActionStatus";
import { useAppDispatch } from "@/store";
import { sendOtpThunk, verifyOtpThunk } from "@/store/slices/authSlice";

export function useOtpAuthFlow() {
  const dispatch = useAppDispatch();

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

  const handleMobileChange = useCallback((rawValue: string) => {
    const digitsOnly = rawValue
      .replace(/\D/g, "")
      .slice(0, AUTH_CONFIG.MOBILE_LENGTH);
    setMobile(digitsOnly);
    setValidationError(null);
  }, []);

  const requestOtp = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      const parsed = mobileNumberSchema.safeParse(mobile);
      if (!parsed.success) {
        setValidationError(
          parsed.error.issues[0]?.message ?? "Invalid mobile number"
        );
        return;
      }
      setValidationError(null);
      try {
        await dispatch(sendOtpThunk(parsed.data)).unwrap();
        setStep("otp");
        setOtpValue("");
        setResendCooldown(AUTH_CONFIG.RESEND_COOLDOWN_SEC);
      } catch {
        // Handled globally by apiToastMiddleware
      }
    },
    [dispatch, mobile]
  );

  const submitOtpCode = useCallback(
    async (code: string) => {
      const parsed = otpCodeSchema.safeParse(code);
      if (!parsed.success) {
        setValidationError(parsed.error.issues[0]?.message ?? "Invalid OTP");
        return;
      }
      setValidationError(null);
      try {
        await dispatch(verifyOtpThunk(code.split(""))).unwrap();
      } catch {
        // Keep OTP screen open so user can correct digits
      }
    },
    [dispatch]
  );

  const handleOtpChange = useCallback(
    (rawValue: string) => {
      const digitsOnly = rawValue
        .replace(/\D/g, "")
        .slice(0, AUTH_CONFIG.OTP_LENGTH);
      setOtpValue(digitsOnly);
      setValidationError(null);
      if (digitsOnly.length === AUTH_CONFIG.OTP_LENGTH) {
        void submitOtpCode(digitsOnly);
      }
    },
    [submitOtpCode]
  );

  const returnToPhoneStep = useCallback(() => {
    setStep("phone");
    setOtpValue("");
    setValidationError(null);
  }, []);

  return {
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
  };
}
