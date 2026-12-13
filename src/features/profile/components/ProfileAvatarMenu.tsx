import { CameraIcon, EyeIcon, ImageUpIcon, Loader2Icon, Trash2Icon } from "lucide-react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFilePicker } from "@/hooks/useFilePicker";

interface ProfileAvatarMenuProps {
  avatarUrl?: string;
  name: string;
  isUploading: boolean;
  onView: () => void;
  onTakePhoto: () => void;
  onUpload: (file: File) => void;
  onRemove: () => void;
}

export function ProfileAvatarMenu({
  avatarUrl,
  name,
  isUploading,
  onView,
  onTakePhoto,
  onUpload,
  onRemove,
}: ProfileAvatarMenuProps) {
  const { inputRef, openPicker, handleChange } = useFilePicker(onUpload);
  const hasAvatar = Boolean(avatarUrl);

  return (
    <div className="flex flex-col items-center gap-3">
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleChange} />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Change profile photo"
            className="group relative rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <UserAvatar src={avatarUrl} name={name} size="2xl" ring />
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity">
              {isUploading ? (
                <Loader2Icon className="size-6 animate-spin" />
              ) : (
                <>
                  <CameraIcon className="size-6" />
                  <span className="text-[11px] font-medium mt-1">Edit Photo</span>
                </>
              )}
            </div>
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="center" className="w-48">
          {hasAvatar && (
            <DropdownMenuItem onClick={onView}>
              <EyeIcon className="size-4" />
              View Photo
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={onTakePhoto}>
            <CameraIcon className="size-4" />
            Take Photo
          </DropdownMenuItem>
          <DropdownMenuItem onClick={openPicker}>
            <ImageUpIcon className="size-4" />
            Upload Photo
          </DropdownMenuItem>
          {hasAvatar && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onRemove}>
                <Trash2Icon className="size-4" />
                Remove Photo
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {isUploading && (
        <p className="text-xs text-primary font-medium animate-pulse">Uploading profile photo...</p>
      )}
    </div>
  );
}
