import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { INITIAL_STATUS_STORIES } from "@/features/status/constants/status.constants";
import type { StatusSlide, StatusStory } from "@/types/models";

export interface StatusState {
  stories: StatusStory[];
  viewingStoryId: string | null;
}

const initialState: StatusState = {
  stories: INITIAL_STATUS_STORIES,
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
