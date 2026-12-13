import { useId } from "react";
import { CameraIcon } from "lucide-react";
import { useFilePicker } from "@/hooks/useFilePicker";

interface GroupAvatarPickerProps {
  previewUrl: string | null;
  onPick: (file: File) => void | Promise<void>;
}

export function GroupAvatarPicker({ previewUrl, onPick }: GroupAvatarPickerProps) {
  const inputId = useId();
  const { inputRef, handleChange } = useFilePicker(onPick);

  return (
    <div className="flex flex-col items-center gap-2">
      <label
        htmlFor={inputId}
        className="group relative flex size-28 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-primary/50 bg-muted/60 hover:border-primary transition-colors"
      >
        {previewUrl ? (
          <img src={previewUrl} alt="Group preview" className="size-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-1 text-muted-foreground group-hover:text-primary transition-colors">
            <CameraIcon className="size-6" />
            <span className="text-[11px] font-medium">Group Icon</span>
          </div>
        )}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleChange}
        />
      </label>
    </div>
  );
}
