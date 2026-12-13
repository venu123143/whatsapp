import { PlusIcon } from "lucide-react";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import type { StatusStory, User } from "@/types/models";

interface MyStatusCardProps {
  story: StatusStory;
  user: User | null;
  onView: () => void;
  onAdd: () => void;
}

export function MyStatusCard({ story, user, onView, onAdd }: MyStatusCardProps) {
  const latestSlide = story.slides.at(-1);
  const slideCount = story.slides.length;

  return (
    <div className="flex items-center justify-between rounded-2xl border bg-card p-3 shadow-2xs">
      <button
        type="button"
        onClick={onView}
        className="flex flex-1 items-center gap-3 text-left cursor-pointer"
      >
        <div className="relative">
          <UserAvatar
            src={latestSlide?.imageUrl ?? user?.profile}
            name={user?.name || story.userName}
            size="lg"
            ring
          />
          <span className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
            <PlusIcon className="size-3" />
          </span>
        </div>
        <div>
          <p className="text-sm font-semibold">{story.userName}</p>
          <p className="text-xs text-muted-foreground">
            {slideCount} slide{slideCount === 1 ? "" : "s"} · {story.timestamp}
          </p>
        </div>
      </button>

      <Button size="sm" variant="outline" className="rounded-full" onClick={onAdd}>
        Add
      </Button>
    </div>
  );
}
