import { ArrowLeftIcon } from "lucide-react";
import { AppSideSheet } from "@/components/shared/AppSideSheet";
import { Button } from "@/components/ui/button";
import { useDirectoryUsers } from "@/features/contacts/hooks/useDirectoryUsers";
import {
  GroupDetailsForm,
  GroupMemberPicker,
} from "@/features/groups/components/create-group";
import { CREATE_GROUP_STEPS } from "@/features/groups/constants/groups.constants";
import { useCreateGroupForm } from "@/features/groups/hooks/useCreateGroupForm";
import { useSideSheet } from "@/hooks/useSideSheet";

export function CreateGroupSheet() {
  const { isOpen, close } = useSideSheet("create-group");
  const form = useCreateGroupForm({ onCreated: close });

  const { filteredUsers, isInitialLoading } = useDirectoryUsers({
    enabled: isOpen,
    query: form.search,
    fetchPolicy: "if-empty",
  });

  const isMembersStep = form.step === CREATE_GROUP_STEPS.MEMBERS;
  const selectedCount = form.selectedUsers.length;

  const handleClose = () => {
    form.reset();
    close();
  };

  return (
    <AppSideSheet
      open={isOpen}
      onClose={handleClose}
      title={isMembersStep ? "Add Group Members" : "Group Details"}
      description={
        isMembersStep
          ? `Selected ${selectedCount} participant${selectedCount === 1 ? "" : "s"}`
          : "Set a group name, photo, and optional description."
      }
      headerLeading={
        !isMembersStep && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Back to member selection"
            onClick={form.goToMembers}
          >
            <ArrowLeftIcon className="size-4" />
          </Button>
        )
      }
    >
      {isMembersStep ? (
        <GroupMemberPicker
          contacts={filteredUsers}
          selectedUsers={form.selectedUsers}
          isSelected={form.isSelected}
          isLoading={isInitialLoading}
          search={form.search}
          onSearchChange={form.setSearch}
          onToggleMember={form.toggleMember}
          onContinue={form.goToDetails}
        />
      ) : (
        <GroupDetailsForm
          groupName={form.groupName}
          onGroupNameChange={form.setGroupName}
          groupAbout={form.groupAbout}
          onGroupAboutChange={form.setGroupAbout}
          avatarPreview={form.avatarPreview}
          onPickAvatar={form.pickAvatar}
          members={form.selectedUsers}
          isCreating={form.isCreating}
          canSubmit={form.canSubmit}
          onSubmit={(e) => void form.submit(e)}
        />
      )}
    </AppSideSheet>
  );
}
