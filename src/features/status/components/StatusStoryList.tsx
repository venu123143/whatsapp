import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import type { StatusStory } from "@/types/models";

interface StatusStoryListProps {
  title: string;
  stories: StatusStory[];
  /** Viewed stories are dimmed, have no ring and hide the slide counter. */
  variant?: "unviewed" | "viewed";
  onSelect: (storyId: string) => void;
}

export function StatusStoryList({
  title,
  stories,
  variant = "unviewed",
  onSelect,
}: StatusStoryListProps) {
  if (stories.length === 0) return null;
  const isUnviewed = variant === "unviewed";

  return (
    <section className="space-y-1.5">
      <p className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      {stories.map((story) => (
        <button
          key={story.id}
          type="button"
          onClick={() => onSelect(story.id)}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted/60 transition-colors cursor-pointer",
            !isUnviewed && "opacity-80"
          )}
        >
          <UserAvatar
            src={story.slides[0]?.imageUrl}
            name={story.userName}
            size="lg"
            ring={isUnviewed}
          />
          <div className="min-w-0 flex-1">
            <p className={cn("truncate text-sm", isUnviewed ? "font-semibold" : "font-medium")}>
              {story.userName}
            </p>
            <p className="text-xs text-muted-foreground">{story.timestamp}</p>
          </div>
          {isUnviewed && <Badge variant="emerald">{story.slides.length}</Badge>}
        </button>
      ))}
    </section>
  );
}
