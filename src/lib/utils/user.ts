import { formatDisplayName } from "@/lib/utils/phone";
import type { User } from "@/types/models";

const NON_ALPHA_BUCKET = "#";

export function matchesUserQuery(user: Pick<User, "name" | "mobile">, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return Boolean(
    user.name?.toLowerCase().includes(q) || user.mobile?.toLowerCase().includes(q)
  );
}

export function filterUsersByQuery<T extends Pick<User, "name" | "mobile">>(
  users: readonly T[],
  query: string
): T[] {
  if (!query.trim()) return [...users];
  return users.filter((u) => matchesUserQuery(u, query));
}

/** Buckets users by the first letter of their display name, sorted A–Z with `#` for the rest. */
export function groupUsersByInitial<T extends Pick<User, "name" | "mobile">>(
  users: readonly T[]
): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const user of users) {
    const firstChar = formatDisplayName(user.name, user.mobile).charAt(0).toUpperCase();
    const bucket = /[A-Z]/.test(firstChar) ? firstChar : NON_ALPHA_BUCKET;
    const list = groups.get(bucket) ?? [];
    list.push(user);
    groups.set(bucket, list);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}
