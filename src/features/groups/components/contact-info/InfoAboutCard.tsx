import { GROUP_COPY } from "@/features/groups/constants/groups.constants";
import { APP_DEFAULTS } from "@/lib/constants";

interface InfoAboutCardProps {
  about?: string | null;
  isGroup: boolean;
}

export function InfoAboutCard({ about, isGroup }: InfoAboutCardProps) {
  const fallback = isGroup ? GROUP_COPY.NO_DESCRIPTION : APP_DEFAULTS.DEFAULT_ABOUT;

  return (
    <div className="rounded-2xl border bg-card p-4 space-y-1">
      <p className="text-xs font-semibold text-primary">{isGroup ? "Group Description" : "About"}</p>
      <p className="text-sm text-foreground">{about || fallback}</p>
    </div>
  );
}
