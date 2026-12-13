export const GROUP_FORM_LIMITS = {
  NAME_MAX_LENGTH: 60,
  ABOUT_MAX_LENGTH: 200,
  ABOUT_ROWS: 3,
} as const;

export const GROUPS_CONFIG = {
  MEMBER_SKELETON_ROWS: 7,
  MEMBER_CHIP_MAX_WIDTH_PX: 100,
} as const;

export const CREATE_GROUP_STEPS = {
  MEMBERS: "members",
  DETAILS: "details",
} as const;

export type CreateGroupStep = (typeof CREATE_GROUP_STEPS)[keyof typeof CREATE_GROUP_STEPS];

export const GROUP_COPY = {
  NO_DESCRIPTION: "No group description added yet.",
  MEMBER_FALLBACK_SUBTITLE: "Available",
  PARTICIPANT_FALLBACK_SUBTITLE: "Member",
} as const;
