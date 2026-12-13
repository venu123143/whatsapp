import { LockIcon, SparklesIcon, VideoIcon } from "lucide-react";
import { APP_DEFAULTS } from "@/lib/constants/app.constants";

export const AUTH_CONFIG = {
  COUNTRY_CODE: APP_DEFAULTS.COUNTRY_CODE,
  MOBILE_LENGTH: 10,
  OTP_LENGTH: 6,
  OTP_HALF_INDEX: 3,
  RESEND_COOLDOWN_SEC: 30,
  APP_VERSION_LABEL: "v2.0",
  INDIAN_MOBILE_REGEX: /^[6-9]\d{9}$/,
  SIX_DIGIT_OTP_REGEX: /^\d{6}$/,
} as const;

export const AUTH_FEATURE_HIGHLIGHTS = [
  {
    icon: LockIcon,
    title: "HttpOnly Token Rotation",
    description:
      "45-day rolling session security with zero tokens exposed to JavaScript.",
  },
  {
    icon: VideoIcon,
    title: "HD Peer-to-Peer Video",
    description:
      "Low-latency WebRTC video & voice calling with live DataChannel chat.",
  },
  {
    icon: SparklesIcon,
    title: "Voice Notes & Media",
    description:
      "Interactive audio waveforms, instant image sharing, and group rooms.",
  },
] as const;
