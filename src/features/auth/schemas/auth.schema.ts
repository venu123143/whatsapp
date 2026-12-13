import { z } from "zod";
import { AUTH_CONFIG } from "@/features/auth/constants/auth.constants";

export const mobileNumberSchema = z
  .string()
  .trim()
  .regex(
    AUTH_CONFIG.INDIAN_MOBILE_REGEX,
    "Enter a valid 10-digit Indian mobile number"
  );

export const otpCodeSchema = z
  .string()
  .regex(
    AUTH_CONFIG.SIX_DIGIT_OTP_REGEX,
    `Please enter all ${AUTH_CONFIG.OTP_LENGTH} digits of your verification code`
  );
