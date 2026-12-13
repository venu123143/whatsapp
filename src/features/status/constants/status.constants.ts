import type { StatusStory } from "@/types/models";

export const STATUS_PLAYER_CONFIG = {
  SLIDE_DURATION_SEC: 8,
  TICK_INTERVAL_MS: 100,
  TICK_STEP_SEC: 0.1,
} as const;

export const STATUS_CAPTIONS = {
  UPLOADED_PHOTO: "Shared a photo",
  CAMERA_PHOTO: "Captured via camera",
} as const;

export const STATUS_TOASTS = {
  UPLOADED: "Added to your status!",
  CAMERA_POSTED: "Photo posted to your status!",
} as const;

export const INITIAL_STATUS_STORIES: StatusStory[] = [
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
