import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CameraIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleDotIcon,
  ImagePlusIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { IconButton } from "@/components/shared/IconButton";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils/cn";
import { compressImageToDataUrl } from "@/lib/utils/file";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  addMyStatusSlide,
  markStoryViewed,
  setViewingStoryId,
} from "@/store/slices/statusSlice";
import { openCameraDialog } from "@/store/slices/uiSlice";
import type { StatusStory } from "@/types/models";

const SLIDE_DURATION_SEC = 8;

function StatusViewerDialog({
  story,
  onClose,
}: {
  story: StatusStory | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const [slideIdx, setSlideIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (story) {
      setSlideIdx(0);
      setElapsed(0);
      setIsPaused(false);
      dispatch(markStoryViewed(story.id));
    }
  }, [story, dispatch]);

  const goNext = useCallback(() => {
    if (!story) return;
    if (slideIdx < story.slides.length - 1) {
      setSlideIdx((i) => i + 1);
      setElapsed(0);
    } else {
      onClose();
    }
  }, [onClose, slideIdx, story]);

  const goPrev = useCallback(() => {
    if (!story) return;
    if (slideIdx > 0) {
      setSlideIdx((i) => i - 1);
      setElapsed(0);
    } else {
      setElapsed(0);
    }
  }, [slideIdx, story]);

  useEffect(() => {
    if (!story || isPaused) return;
    const interval = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 0.1;
        if (next >= SLIDE_DURATION_SEC) {
          goNext();
          return 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [story, isPaused, goNext]);

  useEffect(() => {
    if (!story) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === " ") {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [story, goNext, goPrev]);

  if (!story) return null;
  const activeSlide = story.slides[slideIdx];
  if (!activeSlide) return null;

  return (
    <Dialog open={Boolean(story)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-w-none w-screen h-[100dvh] rounded-none border-0 bg-black/95 p-0 flex flex-col justify-between overflow-hidden text-white"
      >
        <DialogTitle className="sr-only">{story.userName} Status</DialogTitle>

        {/* Segmented Progress Bars + Header */}
        <div className="z-20 space-y-3 bg-gradient-to-b from-black/85 to-transparent px-4 pt-4 pb-6">
          <div className="flex items-center gap-1.5">
            {story.slides.map((slide, idx) => {
              const pct =
                idx < slideIdx
                  ? 100
                  : idx === slideIdx
                  ? Math.min(100, (elapsed / SLIDE_DURATION_SEC) * 100)
                  : 0;
              return (
                <Progress
                  key={slide.id}
                  value={pct}
                  className="h-1 flex-1 bg-white/25"
                />
              );
            })}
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

        {/* Story Media Stage */}
        <div
          onPointerDown={() => setIsPaused(true)}
          onPointerUp={() => setIsPaused(false)}
          className="relative flex-1 flex items-center justify-center px-4 overflow-hidden select-none"
        >
          {slideIdx > 0 && (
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

          {slideIdx < story.slides.length - 1 && (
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

        {/* Caption Footer */}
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

export function StatusPage() {
  const dispatch = useAppDispatch();
  const { stories, viewingStoryId } = useAppSelector((s) => s.status);
  const user = useAppSelector((s) => s.auth.user);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const myStory = useMemo(
    () => stories.find((s) => s.isMyStatus) ?? null,
    [stories]
  );
  const recentStories = useMemo(
    () => stories.filter((s) => !s.isMyStatus && !s.isViewed),
    [stories]
  );
  const viewedStories = useMemo(
    () => stories.filter((s) => !s.isMyStatus && s.isViewed),
    [stories]
  );
  const activeViewingStory = useMemo(
    () => stories.find((s) => s.id === viewingStoryId) ?? null,
    [stories, viewingStoryId]
  );

  const handleUploadStatusImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file);
    dispatch(addMyStatusSlide({ imageUrl: dataUrl, caption: "Shared a photo" }));
    toast.success("Added to your status!");
  };

  return (
    <div className="grid h-full w-full md:grid-cols-12 overflow-hidden pb-16 md:pb-0">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleUploadStatusImage(e)}
      />

      {/* Left Sidebar: Stories List */}
      <aside className="md:col-span-5 lg:col-span-4 flex h-full flex-col border-r bg-sidebar overflow-hidden">
        <header className="flex h-15 shrink-0 items-center justify-between border-b bg-sidebar-header px-4">
          <h1 className="font-display text-lg font-bold">Status Updates</h1>
          <div className="flex items-center gap-1">
            <IconButton
              tooltip="Take status photo"
              onClick={() => dispatch(openCameraDialog("status"))}
            >
              <CameraIcon className="size-4.5" />
            </IconButton>
            <IconButton
              tooltip="Upload status photo"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlusIcon className="size-4.5" />
            </IconButton>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-5">
            {/* My Status */}
            {myStory && (
              <div className="flex items-center justify-between rounded-2xl border bg-card p-3 shadow-2xs">
                <button
                  type="button"
                  onClick={() => dispatch(setViewingStoryId(myStory.id))}
                  className="flex flex-1 items-center gap-3 text-left cursor-pointer"
                >
                  <div className="relative">
                    <UserAvatar
                      src={myStory.slides[myStory.slides.length - 1]?.imageUrl ?? user?.profile}
                      name={user?.name || "My Status"}
                      size="lg"
                      ring
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                      <PlusIcon className="size-3" />
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">My Status</p>
                    <p className="text-xs text-muted-foreground">
                      {myStory.slides.length} slide
                      {myStory.slides.length === 1 ? "" : "s"} ·{" "}
                      {myStory.timestamp}
                    </p>
                  </div>
                </button>

                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Add
                </Button>
              </div>
            )}

            {/* Unviewed Updates */}
            {recentStories.length > 0 && (
              <div className="space-y-1.5">
                <p className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Recent Updates
                </p>
                {recentStories.map((story) => (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => dispatch(setViewingStoryId(story.id))}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted/60 transition-colors cursor-pointer"
                  >
                    <UserAvatar
                      src={story.slides[0]?.imageUrl}
                      name={story.userName}
                      size="lg"
                      ring
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {story.userName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {story.timestamp}
                      </p>
                    </div>
                    <Badge variant="emerald">{story.slides.length}</Badge>
                  </button>
                ))}
              </div>
            )}

            {/* Viewed Updates */}
            {viewedStories.length > 0 && (
              <div className="space-y-1.5">
                <p className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Viewed Updates
                </p>
                {viewedStories.map((story) => (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => dispatch(setViewingStoryId(story.id))}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted/60 transition-colors opacity-80 cursor-pointer"
                    )}
                  >
                    <UserAvatar
                      src={story.slides[0]?.imageUrl}
                      name={story.userName}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {story.userName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {story.timestamp}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </aside>

      {/* Right Desktop Canvas */}
      <main className="hidden md:flex md:col-span-7 lg:col-span-8 h-full items-center justify-center chat-wallpaper p-8">
        <Card className="max-w-md text-center shadow-lg">
          <CardHeader className="items-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <CircleDotIcon className="size-7" />
            </div>
            <CardTitle className="mt-2">Share Ephemeral Moments</CardTitle>
            <CardDescription>
              Select any contact&apos;s update on the left to watch full-screen
              stories, or share your own photo update.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center gap-3">
            <Button
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full"
            >
              <ImagePlusIcon className="size-4" />
              Upload Photo
            </Button>
            <Button
              variant="outline"
              onClick={() => dispatch(openCameraDialog("status"))}
              className="rounded-full"
            >
              <CameraIcon className="size-4" />
              Use Camera
            </Button>
          </CardContent>
        </Card>
      </main>

      <StatusViewerDialog
        story={activeViewingStory}
        onClose={() => dispatch(setViewingStoryId(null))}
      />
    </div>
  );
}

export default StatusPage;
