export function maskPhoneNumber(phone?: string | null): string {
  if (!phone) return "";
  const trimmed = String(phone).trim();
  if (trimmed.length <= 4) return trimmed;
  const lastFour = trimmed.slice(-4);
  const maskedPrefix = trimmed.slice(0, -4).replace(/\d/g, "•");
  return `${maskedPrefix}${lastFour}`;
}

export function formatDisplayName(name?: string | null, fallbackPhone?: string | null): string {
  const clean = name?.trim();
  if (clean && !/^\d{10,}$/.test(clean)) {
    return clean;
  }
  const phoneCandidate = clean || fallbackPhone?.trim() || "";
  if (/^\d{10,}$/.test(phoneCandidate)) {
    return `+91 ${phoneCandidate.slice(0, 5)} ${phoneCandidate.slice(5)}`;
  }
  return phoneCandidate || "Unknown User";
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
