import { z } from "zod";
import { GROUP_FORM_LIMITS } from "@/features/groups/constants/groups.constants";

export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Group name is required")
    .max(GROUP_FORM_LIMITS.NAME_MAX_LENGTH),
  about: z.string().trim().max(GROUP_FORM_LIMITS.ABOUT_MAX_LENGTH),
  memberIds: z.array(z.string()).min(1, "Select at least one group member"),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
