export function formatChatDayDivider(inputDate?: string | null): string {
  if (!inputDate) return "";
  const messageDate = new Date(inputDate);
  if (Number.isNaN(messageDate.getTime())) return "";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMsgDay = new Date(
    messageDate.getFullYear(),
    messageDate.getMonth(),
    messageDate.getDate()
  );

  const diffDays = Math.round(
    (startOfToday.getTime() - startOfMsgDay.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays > 1 && diffDays < 7) {
    return messageDate.toLocaleDateString("en-US", { weekday: "long" });
  }
  if (now.getFullYear() === messageDate.getFullYear()) {
    return messageDate.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
    });
  }
  return messageDate.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatMessageTime(inputDate?: string | null): string {
  if (!inputDate) return "";
  const d = new Date(inputDate);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatSidebarTimestamp(inputDate?: string | null): string {
  if (!inputDate) return "";
  const divider = formatChatDayDivider(inputDate);
  if (divider === "Today") {
    return formatMessageTime(inputDate);
  }
  return divider;
}

export function formatDurationClock(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return "00:00";
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function isDifferentDay(currentIso?: string, previousIso?: string): boolean {
  if (!currentIso) return false;
  if (!previousIso) return true;
  const curr = new Date(currentIso);
  const prev = new Date(previousIso);
  return curr.toDateString() !== prev.toDateString();
}
