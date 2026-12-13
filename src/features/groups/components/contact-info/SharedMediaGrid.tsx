import { ImageIcon } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import type { LightboxItem } from "@/components/shared/MediaLightboxDialog";

interface SharedMediaGridProps {
  items: LightboxItem[];
  onOpen: (index: number) => void;
}

export function SharedMediaGrid({ items, onOpen }: SharedMediaGridProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ImageIcon className="size-6" />}
        title="No shared photos yet"
        description="Photos shared in this conversation will appear here."
      />
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((item, index) => (
        <button
          key={`${item.url}-${index}`}
          type="button"
          onClick={() => onOpen(index)}
          className="aspect-square overflow-hidden rounded-xl border bg-muted hover:opacity-90 transition-opacity cursor-pointer"
        >
          <img src={item.url} alt={`Shared ${index + 1}`} loading="lazy" className="size-full object-cover" />
        </button>
      ))}
    </div>
  );
}
