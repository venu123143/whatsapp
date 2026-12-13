export const PROFILE_FIELD_LIMITS = {
  NAME_MAX_LENGTH: 40,
  ABOUT_MAX_LENGTH: 120,
} as const;

export const PROFILE_COPY = {
  NAME_PLACEHOLDER: "Enter your display name",
  NAME_EMPTY: "Add your name",
  NAME_HELPER: "This name will be visible to your WhatsApp contacts.",
  LOGOUT_ALL_TITLE: "Sign out from all devices?",
  LOGOUT_ALL_DESCRIPTION:
    "This revokes all active 45-day refresh sessions across every browser and device signed in to your account.",
} as const;
