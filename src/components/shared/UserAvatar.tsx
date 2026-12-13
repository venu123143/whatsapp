import { UsersIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils/cn";
import { getInitials } from "@/lib/utils/phone";

type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

const sizeClasses: Record<AvatarSize, string> = {
  xs: "size-6 text-[10px]",
  sm: "size-8 text-xs",
  md: "size-10 text-xs",
  lg: "size-12 text-sm",
  xl: "size-20 text-xl",
  "2xl": "size-36 text-3xl",
};

const dotClasses: Record<AvatarSize, string> = {
  xs: "size-2 right-0 bottom-0",
  sm: "size-2.5 right-0 bottom-0",
  md: "size-2.5 right-0 bottom-0",
  lg: "size-3 right-0.5 bottom-0.5",
  xl: "size-4 right-1 bottom-1",
  "2xl": "size-5 right-2 bottom-2",
};

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: AvatarSize;
  isOnline?: boolean;
  isGroup?: boolean;
  ring?: boolean;
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
}

export function UserAvatar({
  src,
  name,
  size = "md",
  isOnline = false,
  isGroup = false,
  ring = false,
  className,
  onClick,
}: UserAvatarProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "relative inline-flex shrink-0",
        onClick && "cursor-pointer",
        className
      )}
    >
      <Avatar
        className={cn(
          sizeClasses[size],
          ring && "ring-2 ring-primary ring-offset-2 ring-offset-background",
          "border border-border/60 transition-transform"
        )}
      >
        {src ? <AvatarImage src={src} alt={name ?? "Avatar"} /> : null}
        <AvatarFallback className="bg-primary/12 text-primary font-semibold">
          {isGroup ? (
            <UsersIcon className="size-1/2" />
          ) : (
            getInitials(name)
          )}
        </AvatarFallback>
      </Avatar>

      {isOnline && (
        <span
          title="Online"
          className={cn(
            "absolute rounded-full bg-emerald-500 ring-2 ring-background",
            dotClasses[size]
          )}
        />
      )}
    </div>
  );
}
