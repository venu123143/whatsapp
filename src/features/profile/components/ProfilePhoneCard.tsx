import { PhoneIcon } from "lucide-react";
import { withCountryCode } from "@/lib/utils/phone";

export function ProfilePhoneCard({ mobile }: { mobile: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4 flex items-center gap-3">
      <div className="flex size-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
        <PhoneIcon className="size-4" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">Phone Number</p>
        <p className="text-sm font-semibold">{withCountryCode(mobile)}</p>
      </div>
    </div>
  );
}
