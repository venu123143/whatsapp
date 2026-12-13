import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store";

export const selectStories = (state: RootState) => state.status.stories;
export const selectViewingStoryId = (state: RootState) => state.status.viewingStoryId;

export const selectHasUnviewedStories = createSelector(
  [selectStories],
  (stories) => stories.some((s) => !s.isMyStatus && !s.isViewed)
);

export const selectMyStory = createSelector(
  [selectStories],
  (stories) => stories.find((s) => s.isMyStatus) ?? null
);

export const selectRecentUnviewedStories = createSelector(
  [selectStories],
  (stories) => stories.filter((s) => !s.isMyStatus && !s.isViewed)
);

export const selectViewedStories = createSelector(
  [selectStories],
  (stories) => stories.filter((s) => !s.isMyStatus && s.isViewed)
);

export const selectActiveViewingStory = createSelector(
  [selectStories, selectViewingStoryId],
  (stories, viewingId) =>
    viewingId ? stories.find((s) => s.id === viewingId) ?? null : null
);
