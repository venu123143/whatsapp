import { useEffect, useRef, useState } from "react";
import {
  CameraIcon,
  CheckIcon,
  EyeIcon,
  ImageUpIcon,
  Loader2Icon,
  LogOutIcon,
  PencilIcon,
  PhoneIcon,
  ShieldAlertIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { ConfirmAlertDialog } from "@/components/shared/ConfirmAlertDialog";
import { IconButton } from "@/components/shared/IconButton";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useActionStatus } from "@/hooks/useActionStatus";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  logoutAllDevicesThunk,
  logoutThunk,
  updateUserProfileThunk,
  uploadUserAvatarThunk,
} from "@/store/slices/authSlice";
import {
  openCameraDialog,
  openLightbox,
  setActiveSheet,
} from "@/store/slices/uiSlice";

export function ProfileSheet() {
  const dispatch = useAppDispatch();
  const activeSheet = useAppSelector((s) => s.ui.activeSheet);
  const user = useAppSelector((s) => s.auth.user);

  const isOpen = activeSheet === "profile";
  const { isLoading: isUpdatingUser } = useActionStatus(updateUserProfileThunk);
  const { isLoading: isUploadingAvatar } = useActionStatus(
    uploadUserAvatarThunk
  );
  const { isLoading: isLoggingOutAll } = useActionStatus(logoutAllDevicesThunk);

  const [editingField, setEditingField] = useState<"none" | "name" | "about">(
    "none"
  );
  const [nameDraft, setNameDraft] = useState("");
  const [aboutDraft, setAboutDraft] = useState("");
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (user) {
      setNameDraft(user.name ?? "");
      setAboutDraft(user.about ?? "");
    }
  }, [user]);

  if (!user) return null;

  const handleSaveName = async () => {
    await dispatch(
      updateUserProfileThunk({
        id: user._id,
        payload: { name: nameDraft.trim() },
      })
    );
    setEditingField("none");
  };

  const handleSaveAbout = async () => {
    await dispatch(
      updateUserProfileThunk({
        id: user._id,
        payload: { about: aboutDraft.trim() },
      })
    );
    setEditingField("none");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    void dispatch(uploadUserAvatarThunk({ id: user._id, file }));
  };

  const handleRemoveAvatar = () => {
    void dispatch(
      updateUserProfileThunk({
        id: user._id,
        payload: { profile: "" },
      })
    );
  };

  return (
    <>
      <Sheet
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            setEditingField("none");
            dispatch(setActiveSheet("none"));
          }
        }}
      >
        <SheetContent
          side="left"
          className="p-0 flex flex-col w-full sm:max-w-md"
        >
          <SheetHeader className="px-4 py-4">
            <SheetTitle>Your Profile</SheetTitle>
            <SheetDescription>
              Customize your display name, photo, and account sessions.
            </SheetDescription>
          </SheetHeader>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          <ScrollArea className="flex-1">
            <div className="p-6 space-y-6">
              {/* Avatar + Photo Menu */}
              <div className="flex flex-col items-center gap-3">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="group relative rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                    >
                      <UserAvatar
                        src={user.profile}
                        name={user.name || user.mobile}
                        size="2xl"
                        ring
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        {isUploadingAvatar ? (
                          <Loader2Icon className="size-6 animate-spin" />
                        ) : (
                          <>
                            <CameraIcon className="size-6" />
                            <span className="text-[11px] font-medium mt-1">
                              Edit Photo
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent align="center" className="w-48">
                    {user.profile && (
                      <DropdownMenuItem
                        onClick={() =>
                          dispatch(
                            openLightbox({
                              items: [
                                {
                                  url: user.profile!,
                                  caption: user.name || user.mobile,
                                },
                              ],
                              initialIndex: 0,
                            })
                          )
                        }
                      >
                        <EyeIcon className="size-4" />
                        View Photo
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onClick={() => dispatch(openCameraDialog("profile"))}
                    >
                      <CameraIcon className="size-4" />
                      Take Photo
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <ImageUpIcon className="size-4" />
                      Upload Photo
                    </DropdownMenuItem>
                    {user.profile && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={handleRemoveAvatar}
                        >
                          <Trash2Icon className="size-4" />
                          Remove Photo
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>

                {isUploadingAvatar && (
                  <p className="text-xs text-primary font-medium animate-pulse">
                    Uploading profile photo...
                  </p>
                )}
              </div>

              {/* Display Name */}
              <div className="rounded-2xl border bg-card p-4 space-y-2">
                <Label className="text-xs font-semibold text-primary">
                  Your Name
                </Label>
                {editingField === "name" ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      placeholder="Enter your display name"
                      maxLength={40}
                      autoFocus
                    />
                    <IconButton
                      tooltip="Save"
                      variant="default"
                      size="icon-sm"
                      disabled={isUpdatingUser}
                      onClick={() => void handleSaveName()}
                    >
                      {isUpdatingUser ? (
                        <Loader2Icon className="size-3.5 animate-spin" />
                      ) : (
                        <CheckIcon className="size-3.5" />
                      )}
                    </IconButton>
                    <IconButton
                      tooltip="Cancel"
                      size="icon-sm"
                      onClick={() => {
                        setNameDraft(user.name ?? "");
                        setEditingField("none");
                      }}
                    >
                      <XIcon className="size-3.5" />
                    </IconButton>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {user.name || (
                        <span className="italic text-muted-foreground">
                          Add your name
                        </span>
                      )}
                    </p>
                    <IconButton
                      tooltip="Edit name"
                      size="icon-sm"
                      onClick={() => setEditingField("name")}
                    >
                      <PencilIcon className="size-3.5" />
                    </IconButton>
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground">
                  This name will be visible to your WhatsApp contacts.
                </p>
              </div>

              {/* About */}
              <div className="rounded-2xl border bg-card p-4 space-y-2">
                <Label className="text-xs font-semibold text-primary">
                  About
                </Label>
                {editingField === "about" ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      value={aboutDraft}
                      onChange={(e) => setAboutDraft(e.target.value)}
                      placeholder="Hey there! I am using WhatsApp."
                      maxLength={120}
                      autoFocus
                    />
                    <IconButton
                      tooltip="Save"
                      variant="default"
                      size="icon-sm"
                      disabled={isUpdatingUser}
                      onClick={() => void handleSaveAbout()}
                    >
                      {isUpdatingUser ? (
                        <Loader2Icon className="size-3.5 animate-spin" />
                      ) : (
                        <CheckIcon className="size-3.5" />
                      )}
                    </IconButton>
                    <IconButton
                      tooltip="Cancel"
                      size="icon-sm"
                      onClick={() => {
                        setAboutDraft(user.about ?? "");
                        setEditingField("none");
                      }}
                    >
                      <XIcon className="size-3.5" />
                    </IconButton>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm text-foreground">
                      {user.about || "Hey there! I am using WhatsApp."}
                    </p>
                    <IconButton
                      tooltip="Edit about"
                      size="icon-sm"
                      onClick={() => setEditingField("about")}
                    >
                      <PencilIcon className="size-3.5" />
                    </IconButton>
                  </div>
                )}
              </div>

              {/* Phone */}
              <div className="rounded-2xl border bg-card p-4 flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <PhoneIcon className="size-4" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Phone Number</p>
                  <p className="text-sm font-semibold">+91 {user.mobile}</p>
                </div>
              </div>

              <Separator />

              {/* Session Controls */}
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => void dispatch(logoutThunk())}
                >
                  <LogOutIcon className="size-4" />
                  Sign Out of This Device
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => setConfirmLogoutAll(true)}
                >
                  <ShieldAlertIcon className="size-4" />
                  Sign Out From All Devices
                </Button>
              </div>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <ConfirmAlertDialog
        open={confirmLogoutAll}
        onOpenChange={setConfirmLogoutAll}
        title="Sign out from all devices?"
        description="This revokes all active 45-day refresh sessions across every browser and device signed in to your account."
        confirmLabel="Revoke All Sessions"
        variant="destructive"
        isLoading={isLoggingOutAll}
        onConfirm={() => {
          void dispatch(logoutAllDevicesThunk());
          setConfirmLogoutAll(false);
        }}
      />
    </>
  );
}
