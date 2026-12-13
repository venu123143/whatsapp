import { useCallback, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import {
  CREATE_GROUP_STEPS,
  type CreateGroupStep,
} from "@/features/groups/constants/groups.constants";
import { createGroupSchema } from "@/features/groups/schemas/group.schema";
import { MEDIA_LIMITS } from "@/lib/constants";
import { compressImageToDataUrl } from "@/lib/utils/file";
import type { User } from "@/types/models";

/** State machine + submission for the two-step "create group" flow. */
export function useCreateGroupForm({ onCreated }: { onCreated: () => void }) {
  const { createConnection } = useSockets();

  const [step, setStep] = useState<CreateGroupStep>(CREATE_GROUP_STEPS.MEMBERS);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupAbout, setGroupAbout] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const reset = useCallback(() => {
    setStep(CREATE_GROUP_STEPS.MEMBERS);
    setSelectedUsers([]);
    setSearch("");
    setGroupName("");
    setGroupAbout("");
    setAvatarPreview(null);
    setIsCreating(false);
  }, []);

  const toggleMember = useCallback((contact: User) => {
    setSelectedUsers((prev) =>
      prev.some((u) => u._id === contact._id)
        ? prev.filter((u) => u._id !== contact._id)
        : [...prev, contact]
    );
  }, []);

  const isSelected = useCallback(
    (userId: string) => selectedUsers.some((u) => u._id === userId),
    [selectedUsers]
  );

  const pickAvatar = useCallback(async (file: File) => {
    const dataUrl = await compressImageToDataUrl(
      file,
      MEDIA_LIMITS.GROUP_AVATAR_MAX_DIMENSION_PX,
      MEDIA_LIMITS.IMAGE_COMPRESSION_QUALITY
    );
    setAvatarPreview(dataUrl);
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = createGroupSchema.safeParse({
      name: groupName,
      about: groupAbout,
      memberIds: selectedUsers.map((u) => u._id),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid group details");
      return;
    }

    setIsCreating(true);
    try {
      const { name, about, memberIds } = parsed.data;
      const result = await createConnection(memberIds, "group", {
        conn_name: name,
        about: about || undefined,
        profile: avatarPreview || undefined,
      });
      if (result.ok) {
        reset();
        onCreated();
      }
    } finally {
      setIsCreating(false);
    }
  };

  return {
    step,
    goToDetails: () => setStep(CREATE_GROUP_STEPS.DETAILS),
    goToMembers: () => setStep(CREATE_GROUP_STEPS.MEMBERS),
    search,
    setSearch,
    selectedUsers,
    toggleMember,
    isSelected,
    groupName,
    setGroupName,
    groupAbout,
    setGroupAbout,
    avatarPreview,
    pickAvatar,
    isCreating,
    canSubmit: !isCreating && groupName.trim().length > 0,
    submit,
    reset,
  };
}
