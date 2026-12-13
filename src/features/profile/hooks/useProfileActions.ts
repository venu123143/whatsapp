import { useCallback } from "react";
import { useActionStatus } from "@/hooks/useActionStatus";
import type { UpdateUserPayload } from "@/lib/api/services/usersApi";
import { useAppDispatch } from "@/store";
import {
  logoutAllDevicesThunk,
  logoutThunk,
  updateUserProfileThunk,
  uploadUserAvatarThunk,
} from "@/store/slices/authSlice";
import { openCameraDialog, openLightbox } from "@/store/slices/uiSlice";
import type { User } from "@/types/models";

/** All profile mutations in one place, so the sheet's components stay presentational. */
export function useProfileActions(user: User) {
  const dispatch = useAppDispatch();
  const { isLoading: isUpdating } = useActionStatus(updateUserProfileThunk);
  const { isLoading: isUploadingAvatar } = useActionStatus(uploadUserAvatarThunk);
  const { isLoading: isLoggingOutAll } = useActionStatus(logoutAllDevicesThunk);

  const updateProfile = useCallback(
    async (payload: UpdateUserPayload) => {
      await dispatch(updateUserProfileThunk({ id: user._id, payload }));
    },
    [dispatch, user._id]
  );

  const uploadAvatar = useCallback(
    (file: File) => void dispatch(uploadUserAvatarThunk({ id: user._id, file })),
    [dispatch, user._id]
  );

  const viewAvatar = useCallback(() => {
    if (!user.profile) return;
    dispatch(openLightbox({ items: [{ url: user.profile, caption: user.name || user.mobile }] }));
  }, [dispatch, user.profile, user.name, user.mobile]);

  return {
    isUpdating,
    isUploadingAvatar,
    isLoggingOutAll,
    saveName: (name: string) => updateProfile({ name: name.trim() }),
    saveAbout: (about: string) => updateProfile({ about: about.trim() }),
    removeAvatar: () => void updateProfile({ profile: "" }),
    uploadAvatar,
    viewAvatar,
    openCamera: () => dispatch(openCameraDialog("profile")),
    logout: () => void dispatch(logoutThunk()),
    logoutAllDevices: () => void dispatch(logoutAllDevicesThunk()),
  };
}
