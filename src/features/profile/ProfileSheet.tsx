import { AppSideSheet } from "@/components/shared/AppSideSheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  EditableProfileField,
  ProfileAvatarMenu,
  ProfilePhoneCard,
  ProfileSessionActions,
} from "@/features/profile/components";
import {
  PROFILE_COPY,
  PROFILE_FIELD_LIMITS,
} from "@/features/profile/constants/profile.constants";
import { useProfileActions } from "@/features/profile/hooks/useProfileActions";
import { useSideSheet } from "@/hooks/useSideSheet";
import { APP_DEFAULTS } from "@/lib/constants";
import { useAppSelector } from "@/store";
import { selectCurrentUser } from "@/store/selectors";
import type { User } from "@/types/models";

function ProfileSheetBody({ user }: { user: User }) {
  const actions = useProfileActions(user);

  return (
    <ScrollArea className="flex-1">
      <div className="p-6 space-y-6">
        <ProfileAvatarMenu
          avatarUrl={user.profile}
          name={user.name || user.mobile}
          isUploading={actions.isUploadingAvatar}
          onView={actions.viewAvatar}
          onTakePhoto={actions.openCamera}
          onUpload={actions.uploadAvatar}
          onRemove={actions.removeAvatar}
        />

        <EditableProfileField
          label="Your Name"
          value={user.name}
          emptyDisplay={<span className="italic text-muted-foreground">{PROFILE_COPY.NAME_EMPTY}</span>}
          placeholder={PROFILE_COPY.NAME_PLACEHOLDER}
          maxLength={PROFILE_FIELD_LIMITS.NAME_MAX_LENGTH}
          editTooltip="Edit name"
          helperText={PROFILE_COPY.NAME_HELPER}
          isSaving={actions.isUpdating}
          onSave={actions.saveName}
        />

        <EditableProfileField
          label="About"
          value={user.about}
          emptyDisplay={APP_DEFAULTS.DEFAULT_ABOUT}
          placeholder={APP_DEFAULTS.DEFAULT_ABOUT}
          maxLength={PROFILE_FIELD_LIMITS.ABOUT_MAX_LENGTH}
          editTooltip="Edit about"
          isSaving={actions.isUpdating}
          onSave={actions.saveAbout}
        />

        <ProfilePhoneCard mobile={user.mobile} />

        <Separator />

        <ProfileSessionActions
          isLoggingOutAll={actions.isLoggingOutAll}
          onLogout={actions.logout}
          onLogoutAllDevices={actions.logoutAllDevices}
        />
      </div>
    </ScrollArea>
  );
}

export function ProfileSheet() {
  const { isOpen, close } = useSideSheet("profile");
  const user = useAppSelector(selectCurrentUser);

  if (!user) return null;

  return (
    <AppSideSheet
      open={isOpen}
      onClose={close}
      title="Your Profile"
      description="Customize your display name, photo, and account sessions."
    >
      <ProfileSheetBody user={user} />
    </AppSideSheet>
  );
}
