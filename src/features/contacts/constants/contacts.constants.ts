import { UI_DEFAULTS } from "@/lib/constants/ui.constants";

export const CONTACTS_CONFIG = {
  SEARCH_DEBOUNCE_MS: UI_DEFAULTS.SEARCH_DEBOUNCE_MS,
  SKELETON_ROWS: 8,
} as const;

export const CONTACTS_COPY = {
  SEARCH_PLACEHOLDER: "Search by name or phone number...",
  EMPTY_TITLE: "No contacts found",
  EMPTY_DESCRIPTION: "Other registered users will appear here automatically.",
  noMatchesFor: (query: string) => `No contacts matched "${query}".`,
} as const;
