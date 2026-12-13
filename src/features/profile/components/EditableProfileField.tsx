import { useState, type ReactNode } from "react";
import { CheckIcon, Loader2Icon, PencilIcon, XIcon } from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface EditableProfileFieldProps {
  label: string;
  value?: string;
  /** Shown in place of an empty value while not editing. */
  emptyDisplay: ReactNode;
  placeholder: string;
  maxLength: number;
  editTooltip: string;
  helperText?: string;
  isSaving: boolean;
  onSave: (value: string) => Promise<void>;
}

/** Read-only value with an inline edit → save/cancel mode. Owns its own draft state. */
export function EditableProfileField({
  label,
  value = "",
  emptyDisplay,
  placeholder,
  maxLength,
  editTooltip,
  helperText,
  isSaving,
  onSave,
}: EditableProfileFieldProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const startEditing = () => {
    setDraft(value);
    setIsEditing(true);
  };

  const handleSave = async () => {
    await onSave(draft);
    setIsEditing(false);
  };

  return (
    <div className="rounded-2xl border bg-card p-4 space-y-2">
      <Label className="text-xs font-semibold text-primary">{label}</Label>
      {isEditing ? (
        <div className="flex items-center gap-1.5">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleSave();
              if (e.key === "Escape") setIsEditing(false);
            }}
            placeholder={placeholder}
            maxLength={maxLength}
            autoFocus
          />
          <IconButton
            tooltip="Save"
            variant="default"
            size="icon-sm"
            disabled={isSaving}
            onClick={() => void handleSave()}
          >
            {isSaving ? <Loader2Icon className="size-3.5 animate-spin" /> : <CheckIcon className="size-3.5" />}
          </IconButton>
          <IconButton tooltip="Cancel" size="icon-sm" onClick={() => setIsEditing(false)}>
            <XIcon className="size-3.5" />
          </IconButton>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-foreground">{value || emptyDisplay}</p>
          <IconButton tooltip={editTooltip} size="icon-sm" onClick={startEditing}>
            <PencilIcon className="size-3.5" />
          </IconButton>
        </div>
      )}
      {helperText && <p className="text-[11px] text-muted-foreground">{helperText}</p>}
    </div>
  );
}
