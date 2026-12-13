import { useState } from "react";
import { LogOutIcon, ShieldAlertIcon } from "lucide-react";
import { ConfirmAlertDialog } from "@/components/shared/ConfirmAlertDialog";
import { Button } from "@/components/ui/button";
import { PROFILE_COPY } from "@/features/profile/constants/profile.constants";

interface ProfileSessionActionsProps {
  isLoggingOutAll: boolean;
  onLogout: () => void;
  onLogoutAllDevices: () => void;
}

export function ProfileSessionActions({
  isLoggingOutAll,
  onLogout,
  onLogoutAllDevices,
}: ProfileSessionActionsProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" className="w-full justify-start" onClick={onLogout}>
        <LogOutIcon className="size-4" />
        Sign Out of This Device
      </Button>

      <Button
        type="button"
        variant="ghost"
        className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
        onClick={() => setConfirmOpen(true)}
      >
        <ShieldAlertIcon className="size-4" />
        Sign Out From All Devices
      </Button>

      <ConfirmAlertDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={PROFILE_COPY.LOGOUT_ALL_TITLE}
        description={PROFILE_COPY.LOGOUT_ALL_DESCRIPTION}
        confirmLabel="Revoke All Sessions"
        variant="destructive"
        isLoading={isLoggingOutAll}
        onConfirm={() => {
          onLogoutAllDevices();
          setConfirmOpen(false);
        }}
      />
    </div>
  );
}
