import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PauseIcon,
  PlayIcon,
  XIcon,
} from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useStoryPlayer } from "@/features/status/hooks/useStoryPlayer";
import type { StatusStory } from "@/types/models";

interface StatusViewerDialogProps {
  story: StatusStory | null;
  onClose: () => void;
}

export function StatusViewerDialog({
  story,
  onClose,
}: StatusViewerDialogProps) {
  const {
    slideIndex,
    isPaused,
    setIsPaused,
    goNext,
    goPrev,
    getSegmentProgress,
  } = useStoryPlayer(story, onClose);

  if (!story) return null;
  const activeSlide = story.slides[slideIndex];
  if (!activeSlide) return null;

  return (
    <Dialog open={Boolean(story)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-w-none w-screen h-[100dvh] rounded-none border-0 bg-black/95 p-0 flex flex-col justify-between overflow-hidden text-white"
      >
        <DialogTitle className="sr-only">{story.userName} Status</DialogTitle>

        <div className="z-20 space-y-3 bg-gradient-to-b from-black/85 to-transparent px-4 pt-4 pb-6">
          <div className="flex items-center gap-1.5">
            {story.slides.map((slide, idx) => (
              <Progress
                key={slide.id}
                value={getSegmentProgress(idx)}
                className="h-1 flex-1 bg-white/25"
              />
            ))}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <UserAvatar
                src={story.userAvatar}
                name={story.userName}
                size="md"
              />
              <div>
                <h3 className="text-sm font-semibold">{story.userName}</h3>
                <p className="text-xs text-zinc-300">{activeSlide.createdAt}</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <IconButton
                tooltip={isPaused ? "Resume" : "Pause"}
                className="text-white hover:bg-white/15"
                onClick={() => setIsPaused((p) => !p)}
              >
                {isPaused ? (
                  <PlayIcon className="size-4 fill-current" />
                ) : (
                  <PauseIcon className="size-4 fill-current" />
                )}
              </IconButton>
              <IconButton
                tooltip="Close"
                className="text-white hover:bg-white/15"
                onClick={onClose}
              >
                <XIcon className="size-5" />
              </IconButton>
            </div>
          </div>
        </div>

        <div
          onPointerDown={() => setIsPaused(true)}
          onPointerUp={() => setIsPaused(false)}
          className="relative flex-1 flex items-center justify-center px-4 overflow-hidden select-none"
        >
          {slideIndex > 0 && (
            <IconButton
              tooltip="Previous"
              size="icon-lg"
              className="absolute left-4 z-20 bg-black/50 text-white hover:bg-black/75"
              onClick={goPrev}
            >
              <ChevronLeftIcon className="size-6" />
            </IconButton>
          )}

          <img
            src={activeSlide.imageUrl}
            alt={activeSlide.caption ?? story.userName}
            className="max-h-[75dvh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />

          {slideIndex < story.slides.length - 1 && (
            <IconButton
              tooltip="Next"
              size="icon-lg"
              className="absolute right-4 z-20 bg-black/50 text-white hover:bg-black/75"
              onClick={goNext}
            >
              <ChevronRightIcon className="size-6" />
            </IconButton>
          )}
        </div>

        <div className="z-20 bg-gradient-to-t from-black/85 to-transparent px-6 py-6 text-center min-h-16">
          {activeSlide.caption && (
            <p className="mx-auto max-w-lg text-sm sm:text-base font-medium text-zinc-100">
              {activeSlide.caption}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
