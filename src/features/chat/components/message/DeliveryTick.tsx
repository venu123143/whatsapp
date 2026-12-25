import { CheckCheckIcon, CheckIcon, ClockIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { MessageDeliveryStatus } from "@/types/models";

interface DeliveryTickProps {
  sent: boolean;
  seen: boolean;
  status?: MessageDeliveryStatus;
  recipientOnline?: boolean;
  className?: string;
}

export function DeliveryTick({
  sent,
  seen,
  status,
  recipientOnline = false,
  className,
}: DeliveryTickProps) {
  if (!sent) {
    return <ClockIcon className={cn("size-3.5 opacity-70", className)} />;
  }
  if (seen || status === "read") {
    return (
      <CheckCheckIcon
        className={cn("size-4 text-sky-400 dark:text-sky-300", className)}
      />
    );
  }
  if (status === "delivered" || recipientOnline) {
    return <CheckCheckIcon className={cn("size-4 opacity-75", className)} />;
  }
  return <CheckIcon className={cn("size-3.5 opacity-75", className)} />;
}
