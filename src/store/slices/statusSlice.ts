import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { StatusSlide, StatusStory } from "@/types/models";

export interface StatusState {
  stories: StatusStory[];
  viewingStoryId: string | null;
}

const initialStories: StatusStory[] = [
  {
    id: "my-status",
    userName: "My Status",
    timestamp: "Tap to add or view status updates",
    isMyStatus: true,
    isViewed: false,
    slides: [
      {
        id: "my-1",
        imageUrl:
          "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
        caption: "Building with React 19 & shadcn/ui",
        createdAt: "Just now",
      },
    ],
  },
  {
    id: "story-arjun",
    userName: "Arjun Mehta",
    timestamp: "12 minutes ago",
    isViewed: false,
    slides: [
      {
        id: "arjun-1",
        imageUrl:
          "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80",
        caption: "Morning trek above the clouds",
        createdAt: "12 minutes ago",
      },
      {
        id: "arjun-2",
        imageUrl:
          "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80",
        caption: "Golden hour reflections",
        createdAt: "8 minutes ago",
      },
    ],
  },
  {
    id: "story-priya",
    userName: "Priya Sharma",
    timestamp: "42 minutes ago",
    isViewed: true,
    slides: [
      {
        id: "priya-1",
        imageUrl:
          "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
        caption: "Weekend coffee & design sprint",
        createdAt: "42 minutes ago",
      },
    ],
  },
];

const initialState: StatusState = {
  stories: initialStories,
  viewingStoryId: null,
};

const statusSlice = createSlice({
  name: "status",
  initialState,
  reducers: {
    setViewingStoryId(state, action: PayloadAction<string | null>) {
      state.viewingStoryId = action.payload;
    },
    markStoryViewed(state, action: PayloadAction<string>) {
      const story = state.stories.find((s) => s.id === action.payload);
      if (story && !story.isMyStatus) {
        story.isViewed = true;
      }
    },
    addMyStatusSlide(
      state,
      action: PayloadAction<{ imageUrl: string; caption?: string }>
    ) {
      const slide: StatusSlide = {
        id: `slide-${Date.now()}`,
        imageUrl: action.payload.imageUrl,
        caption: action.payload.caption,
        createdAt: "Just now",
      };
      const myStory = state.stories.find((s) => s.isMyStatus);
      if (myStory) {
        myStory.slides.push(slide);
        myStory.timestamp = "Updated just now";
      }
    },
  },
});

export const { setViewingStoryId, markStoryViewed, addMyStatusSlide } =
  statusSlice.actions;

export default statusSlice.reducer;
