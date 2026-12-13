import { useState } from "react";
import EmojiPicker, { Theme, type EmojiClickData } from "emoji-picker-react";
import { SmileIcon } from "lucide-react";
import { useTheme } from "@/app/providers/ThemeProvider";
import { IconButton } from "@/components/shared/IconButton";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CHAT_UI_CONSTANTS } from "@/features/chat/constants/chat.constants";

interface EmojiPickerPopoverProps {
  onSelectEmoji: (emoji: string) => void;
}

export function EmojiPickerPopover({ onSelectEmoji }: EmojiPickerPopoverProps) {
  const { resolvedTheme } = useTheme();
  const [open, setOpen] = useState(false);

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    onSelectEmoji(emojiData.emoji);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <IconButton tooltip="Emoji" className="shrink-0 mb-0.5">
          <SmileIcon className="size-5" />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="w-auto border-0 bg-transparent p-0 shadow-none"
      >
        <EmojiPicker
          onEmojiClick={handleEmojiClick}
          theme={resolvedTheme === "dark" ? Theme.DARK : Theme.LIGHT}
          lazyLoadEmojis
          width={CHAT_UI_CONSTANTS.EMOJI_PICKER_WIDTH}
          height={CHAT_UI_CONSTANTS.EMOJI_PICKER_HEIGHT}
        />
      </PopoverContent>
    </Popover>
  );
}
