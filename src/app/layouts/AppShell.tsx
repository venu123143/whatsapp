import { Outlet } from "react-router-dom";
import { toast } from "sonner";
import { useSockets } from "@/app/providers/SocketProvider";
import { AppNavRail } from "@/components/shared/AppNavRail";
import { CameraCaptureDialog } from "@/components/shared/CameraCaptureDialog";
import { MediaLightboxDialog } from "@/components/shared/MediaLightboxDialog";
import { IncomingCallBanner } from "@/features/calls/components/IncomingCallBanner";
import { VideoCallOverlay } from "@/features/calls/components/VideoCallOverlay";
import { NewChatSheet } from "@/features/contacts/NewChatSheet";
import { ContactInfoSheet } from "@/features/groups/ContactInfoSheet";
import { CreateGroupSheet } from "@/features/groups/CreateGroupSheet";
import { ProfileSheet } from "@/features/profile/ProfileSheet";
import { usersApi } from "@/lib/api/services/usersApi";
import { useAppDispatch, useAppSelector } from "@/store";
import { uploadUserAvatarThunk } from "@/store/slices/authSlice";
import { addMyStatusSlide } from "@/store/slices/statusSlice";
import { closeCameraDialog, closeLightbox } from "@/store/slices/uiSlice";
import type { ChatMessage } from "@/types/models";

export function AppShell() {
  const dispatch = useAppDispatch();
  const { sendChatMessage } = useSockets();

  const user = useAppSelector((s) => s.auth.user);
  const { connections, activeRoomId } = useAppSelector((s) => s.chat);
  const { cameraDialog, lightbox } = useAppSelector((s) => s.ui);

  const handleGlobalCameraCapture = async (file: File, dataUrl: string) => {
    if (!user) return;

    if (cameraDialog.target === "profile") {
      void dispatch(uploadUserAvatarThunk({ id: user._id, file }));
      return;
    }

    if (cameraDialog.target === "status") {
      dispatch(
        addMyStatusSlide({ imageUrl: dataUrl, caption: "Captured via camera" })
      );
      toast.success("Photo posted to your status!");
      return;
    }

    if (cameraDialog.target === "chat") {
      const room = connections.find((c) => c.room_id === activeRoomId);
      if (!room) return;

      let finalUrl = dataUrl;
      try {
        const uploaded = await usersApi.uploadChatImages([file]);
        if (uploaded?.data?.[0]?.url) {
          finalUrl = uploaded.data[0].url;
        }
      } catch {
        // Fallback to captured dataUrl seamlessly
      }

      const photoMsg: ChatMessage = {
        clientTempId: `cam-${Date.now()}`,
        room_id: room.room_id,
        message: "image",
        date: new Date().toISOString(),
        msgType: "image",
        conn_type: room.conn_type,
        file: finalUrl,
        isMyMsg: true,
        seen: false,
        send: false,
        replyFor: null,
        sender: {
          id: user._id,
          name: user.name,
          mobile: user.mobile,
          profile: user.profile,
        },
      };
      sendChatMessage(photoMsg);
    }
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      <AppNavRail />

      <main className="relative flex-1 h-full min-w-0 overflow-hidden">
        <Outlet />
      </main>

      {/* Global Slide-Over Sheets */}
      <ProfileSheet />
      <NewChatSheet />
      <CreateGroupSheet />
      <ContactInfoSheet />

      {/* Global Call Signalling UI */}
      <IncomingCallBanner />
      <VideoCallOverlay />

      {/* Global Media Lightbox & Camera Modals */}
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
        title={
          cameraDialog.target === "profile"
            ? "Take Profile Photo"
            : cameraDialog.target === "status"
            ? "Capture Status Update"
            : "Send Camera Photo"
        }
        onCapture={(file, dataUrl) => void handleGlobalCameraCapture(file, dataUrl)}
      />
    </div>
  );
}
