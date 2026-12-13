import { CameraIcon, ImagePlusIcon } from "lucide-react";
import { IconButton } from "@/components/shared/IconButton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  MyStatusCard,
  StatusStoryList,
  StatusViewerDialog,
  StatusWelcomePane,
} from "@/features/status/components";
import { useStatusComposer } from "@/features/status/hooks/useStatusComposer";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  selectActiveViewingStory,
  selectCurrentUser,
  selectMyStory,
  selectRecentUnviewedStories,
  selectViewedStories,
} from "@/store/selectors";
import { setViewingStoryId } from "@/store/slices/statusSlice";

export function StatusPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const myStory = useAppSelector(selectMyStory);
  const recentStories = useAppSelector(selectRecentUnviewedStories);
  const viewedStories = useAppSelector(selectViewedStories);
  const activeViewingStory = useAppSelector(selectActiveViewingStory);

  const { fileInputRef, openFilePicker, handleFileChange, openCamera } = useStatusComposer();

  const viewStory = (storyId: string | null) => dispatch(setViewingStoryId(storyId));

  return (
    <div className="grid h-full w-full md:grid-cols-12 overflow-hidden pb-16 md:pb-0">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <aside className="md:col-span-5 lg:col-span-4 flex h-full flex-col border-r bg-sidebar overflow-hidden">
        <header className="flex h-15 shrink-0 items-center justify-between border-b bg-sidebar-header px-4">
          <h1 className="font-display text-lg font-bold">Status Updates</h1>
          <div className="flex items-center gap-1">
            <IconButton tooltip="Take status photo" onClick={openCamera}>
              <CameraIcon className="size-4.5" />
            </IconButton>
            <IconButton tooltip="Upload status photo" onClick={openFilePicker}>
              <ImagePlusIcon className="size-4.5" />
            </IconButton>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-5">
            {myStory && (
              <MyStatusCard
                story={myStory}
                user={user}
                onView={() => viewStory(myStory.id)}
                onAdd={openFilePicker}
              />
            )}
            <StatusStoryList title="Recent Updates" stories={recentStories} onSelect={viewStory} />
            <StatusStoryList
              title="Viewed Updates"
              stories={viewedStories}
              variant="viewed"
              onSelect={viewStory}
            />
          </div>
        </ScrollArea>
      </aside>

      <StatusWelcomePane onUpload={openFilePicker} onOpenCamera={openCamera} />

      <StatusViewerDialog story={activeViewingStory} onClose={() => viewStory(null)} />
    </div>
  );
}

export default StatusPage;
