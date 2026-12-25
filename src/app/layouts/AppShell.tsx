import { Outlet } from "react-router-dom";
import { useGlobalCameraCapture } from "@/app/hooks/useGlobalCameraCapture";
import { AppNavRail } from "@/components/shared/AppNavRail";
import { CameraCaptureDialog } from "@/components/shared/CameraCaptureDialog";
import { MediaLightboxDialog } from "@/components/shared/MediaLightboxDialog";
// Import sub-barrels, not feature roots: the roots re-export lazily loaded pages.
import { IncomingCallBanner, VideoCallOverlay } from "@/features/calls/components/overlay";
import { NewChatSheet } from "@/features/contacts";
import { ContactInfoSheet, CreateGroupSheet } from "@/features/groups";
import { ProfileSheet } from "@/features/profile";
import { CAMERA_DIALOG_TITLES } from "@/constants/constant";
import { useAppDispatch, useAppSelector } from "@/store";
import { selectCameraDialog, selectLightbox } from "@/store/selectors";
import { closeCameraDialog, closeLightbox } from "@/store/slices/uiSlice";

export function AppShell() {
  const dispatch = useAppDispatch();
  const cameraDialog = useAppSelector(selectCameraDialog);
  const lightbox = useAppSelector(selectLightbox);
  const handleCameraCapture = useGlobalCameraCapture();

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      <AppNavRail />

      <main className="relative flex-1 h-full min-w-0 overflow-hidden">
        <Outlet />
      </main>

      {/* Global slide-over sheets */}
      <ProfileSheet />
      <NewChatSheet />
      <CreateGroupSheet />
      <ContactInfoSheet />

      {/* Global call signalling UI */}
      <IncomingCallBanner />
      <VideoCallOverlay />

      {/* Global media lightbox & camera */}
      <MediaLightboxDialog
        open={lightbox.open}
        onOpenChange={(open) => {
          if (!open) dispatch(closeLightbox());
        }}
        items={lightbox.items}
        initialIndex={lightbox.initialIndex}
      />

      <CameraCaptureDialog
        open={cameraDialog.open}
        onOpenChange={(open) => {
          if (!open) dispatch(closeCameraDialog());
        }}
        title={CAMERA_DIALOG_TITLES[cameraDialog.target]}
        onCapture={(file, dataUrl) => void handleCameraCapture(file, dataUrl)}
      />
    </div>
  );
}
