import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2Icon, MessageSquareTextIcon } from "lucide-react";
import { useAppSelector } from "@/store";
import { selectCurrentUser, selectIsBootstrapped } from "@/store/selectors";

function BootSplash() {
  return (
    <div className="flex h-[100dvh] w-full flex-col items-center justify-center gap-4 bg-background">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-sm">
        <MessageSquareTextIcon className="size-7" />
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
        <Loader2Icon className="size-4 animate-spin text-primary" />
        <span>Restoring secure session...</span>
      </div>
    </div>
  );
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const user = useAppSelector(selectCurrentUser);
  const bootstrapped = useAppSelector(selectIsBootstrapped);
  const location = useLocation();

  if (!bootstrapped && !user) {
    return <BootSplash />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

export function GuestRoute({ children }: { children: ReactNode }) {
  const user = useAppSelector(selectCurrentUser);
  const bootstrapped = useAppSelector(selectIsBootstrapped);

  if (!bootstrapped && !user) {
    return <BootSplash />;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
