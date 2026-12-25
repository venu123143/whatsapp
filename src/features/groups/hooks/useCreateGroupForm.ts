import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { CREATE_GROUP_STEPS, type CreateGroupStep, MEDIA_LIMITS } from "@/constants/constant";
import { createGroupSchema } from "@/features/groups/schemas/group.schema";
import { uploadSingleFileToS3 } from "@/lib/api/services/uploadService";
import { revokeObjectUrlSafe } from "@/lib/utils/file";
import type { User } from "@/types/models";

/** State machine + submission for the two-step "create group" flow. */
export function useCreateGroupForm({ onCreated }: { onCreated: () => void }) {
  const { createConnection } = useSockets();

  const [step, setStep] = useState<CreateGroupStep>(CREATE_GROUP_STEPS.MEMBERS);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupAbout, setGroupAbout] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const previewRef = useRef<string | null>(null);
  useEffect(() => {
    previewRef.current = avatarPreview;
  }, [avatarPreview]);
  useEffect(() => () => revokeObjectUrlSafe(previewRef.current), []);

  const reset = useCallback(() => {
    revokeObjectUrlSafe(previewRef.current);
    setStep(CREATE_GROUP_STEPS.MEMBERS);
    setSelectedUsers([]);
    setSearch("");
    setGroupName("");
    setGroupAbout("");
    setAvatarFile(null);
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

  const pickAvatar = useCallback((file: File) => {
    revokeObjectUrlSafe(previewRef.current);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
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
      let profileUrl: string | undefined;
      if (avatarFile) {
        const uploaded = await uploadSingleFileToS3(avatarFile, {
          maxDimension: MEDIA_LIMITS.GROUP_AVATAR_MAX_DIMENSION_PX,
          quality: MEDIA_LIMITS.IMAGE_COMPRESSION_QUALITY,
        });
        profileUrl = uploaded.url;
      }

      const { name, about, memberIds } = parsed.data;
      const result = await createConnection(memberIds, "group", {
        conn_name: name,
        about: about || undefined,
        profile: profileUrl,
      });
      if (result.ok) {
        reset();
        onCreated();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create group");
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
