import { formatDisplayName } from "@/lib/utils/phone";
import type { ChatFilterTab } from "@/store/slices/chatSlice";
import type { ChatConnection, User } from "@/types/models";

export function filterChatConnections(
  connections: ChatConnection[],
  filterTab: ChatFilterTab,
  rawQuery: string
): ChatConnection[] {
  const query = rawQuery.trim().toLowerCase();

  return connections.filter((conn) => {
    if (filterTab === "unread" && conn.unreadCount <= 0) return false;
    if (filterTab === "groups" && conn.conn_type !== "group") return false;
    if (!query) return true;

    const matchesName = conn.display_name?.toLowerCase().includes(query);
    const matchesLastMessage = conn.lastMessage?.message
      ?.toLowerCase()
      .includes(query);
    return Boolean(matchesName || matchesLastMessage);
  });
}

export function filterUsersByQuery(users: User[], rawQuery: string): User[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return users;
  return users.filter(
    (u) =>
      u.name?.toLowerCase().includes(query) ||
      u.mobile?.toLowerCase().includes(query)
  );
}

export function groupUsersAlphabetically(
  users: User[],
  rawQuery: string
): Array<[string, User[]]> {
  const filtered = filterUsersByQuery(users, rawQuery);
  const buckets: Record<string, User[]> = {};

  for (const user of filtered) {
    const label = formatDisplayName(user.name, user.mobile);
    const firstChar = label.charAt(0).toUpperCase();
    const key = /[A-Z]/.test(firstChar) ? firstChar : "#";
    if (!buckets[key]) buckets[key] = [];
    buckets[key].push(user);
  }

  return Object.entries(buckets).sort(([a], [b]) => a.localeCompare(b));
}
