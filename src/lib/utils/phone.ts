import { APP_DEFAULTS } from "@/lib/constants/app.constants";

const FULL_PHONE_REGEX = /^\d{10,}$/;

export function maskPhoneNumber(phone?: string | null): string {
  if (!phone) return "";
  const trimmed = String(phone).trim();
  if (trimmed.length <= 4) return trimmed;
  const lastFour = trimmed.slice(-4);
  const maskedPrefix = trimmed.slice(0, -4).replace(/\d/g, "•");
  return `${maskedPrefix}${lastFour}`;
}

/** `9876543210` → `+91 9876543210`. Returns an empty string for missing numbers. */
export function withCountryCode(phone?: string | null): string {
  const trimmed = phone?.trim();
  return trimmed ? `${APP_DEFAULTS.COUNTRY_CODE} ${trimmed}` : "";
}

export function formatDisplayName(name?: string | null, fallbackPhone?: string | null): string {
  const clean = name?.trim();
  if (clean && !FULL_PHONE_REGEX.test(clean)) {
    return clean;
  }
  const phoneCandidate = clean || fallbackPhone?.trim() || "";
  if (FULL_PHONE_REGEX.test(phoneCandidate)) {
    return `${APP_DEFAULTS.COUNTRY_CODE} ${phoneCandidate.slice(0, 5)} ${phoneCandidate.slice(5)}`;
  }
  return phoneCandidate || APP_DEFAULTS.UNKNOWN_USER_LABEL;
}

export function getInitials(label?: string | null): string {
  if (!label) return "U";
  const cleaned = label.replace(/[^\p{L}\p{N}\s]/gu, "").trim();
  if (!cleaned) return "U";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
