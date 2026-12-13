import { SearchIcon } from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import { SearchInput } from "@/components/shared/SearchInput";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface ChatSearchPopoverProps {
  value: string;
  onChange: (query: string) => void;
}

export function ChatSearchPopover({ value, onChange }: ChatSearchPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <IconButton
          tooltip="Search in chat"
          variant={value ? "secondary" : "ghost"}
        >
          <SearchIcon className="size-4.5" />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-2.5">
        <SearchInput
          value={value}
          onChange={onChange}
          placeholder="Find messages in this chat..."
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
