import { configureStore } from "@reduxjs/toolkit";
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "react-redux";
import authReducer from "@/store/slices/authSlice";
import chatReducer from "@/store/slices/chatSlice";
import callsReducer from "@/store/slices/callsSlice";
import uiReducer from "@/store/slices/uiSlice";
import statusReducer from "@/store/slices/statusSlice";
import networkReducer from "@/store/slices/networkSlice";
import { apiLifecycleMiddleware } from "@/store/middleware/apiLifecycleMiddleware";
import { apiToastMiddleware } from "@/store/middleware/apiToastMiddleware";
import { sessionListenerMiddleware } from "@/store/middleware/sessionListenerMiddleware";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    chat: chatReducer,
    calls: callsReducer,
    ui: uiReducer,
    status: statusReducer,
    network: networkReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware()
      .prepend(sessionListenerMiddleware.middleware)
      .concat(apiLifecycleMiddleware, apiToastMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
