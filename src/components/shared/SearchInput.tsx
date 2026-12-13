import * as React from "react";
import { SearchIcon, XIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";

interface SearchInputProps extends Omit<React.ComponentProps<"input">, "onChange"> {
  value: string;
  onChange: (value: string) => void;
  containerClassName?: string;
  rightSlot?: React.ReactNode;
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  containerClassName,
  className,
  rightSlot,
  ...props
}: SearchInputProps) {
  return (
    <div className={cn("relative flex items-center gap-2", containerClassName)}>
      <div className="relative flex-1">
        <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn("pl-9 pr-8 h-9 rounded-xl bg-muted/65 border-transparent focus-visible:bg-background", className)}
          {...props}
        />
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 transition-colors cursor-pointer"
          >
            <XIcon className="size-3.5" />
          </button>
        )}
      </div>
      {rightSlot}
    </div>
  );
}
