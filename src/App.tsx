import { Suspense, lazy, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Loader2Icon } from "lucide-react";
import { GuestRoute, ProtectedRoute } from "@/app/guards/AuthGuards";
import { AppShell } from "@/app/layouts/AppShell";
import { CallSessionProvider } from "@/app/providers/CallSessionProvider";
import { SocketProvider } from "@/app/providers/SocketProvider";
import { ThemeProvider, useTheme } from "@/app/providers/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SESSION_EXPIRED_EVENT } from "@/lib/api/axiosClient";
import { useAppDispatch } from "@/store";
import { loadSession, sessionExpired } from "@/store/slices/authSlice";

const LoginPage = lazy(() => import("@/features/auth/LoginPage"));
const ChatWorkspacePage = lazy(() => import("@/features/chat/ChatWorkspacePage"));
const CallsHubPage = lazy(() => import("@/features/calls/CallsHubPage"));
const StatusPage = lazy(() => import("@/features/status/StatusPage"));

function PageFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-background">
      <Loader2Icon className="size-6 animate-spin text-primary" />
    </div>
  );
}

function AppContent() {
  const dispatch = useAppDispatch();
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    void dispatch(loadSession());
  }, [dispatch]);

  useEffect(() => {
    const onExpired = () => {
      dispatch(sessionExpired());
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [dispatch]);

  return (
    <SocketProvider>
      <CallSessionProvider>
        <Toaster theme={resolvedTheme} />
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginPage />
                </GuestRoute>
              }
            />

            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<ChatWorkspacePage />} />
              <Route path="/calls" element={<CallsHubPage />} />
              <Route path="/status" element={<StatusPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </CallSessionProvider>
    </SocketProvider>
  );
}

export function App() {
  return (
    <ThemeProvider defaultTheme="dark">
      <TooltipProvider>
        <AppContent />
      </TooltipProvider>
    </ThemeProvider>
  );
}

export default App;
