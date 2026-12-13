import { cn } from "@/lib/utils/cn";

interface BubbleTailProps {
  direction: "outgoing" | "incoming";
  className?: string;
}

/**
 * Signature WhatsApp curved speech-bubble tail attached to the top starting corner.
 * Uses a 1px inner overlap (`viewBox="-1 0 9 13"`) so no sub-pixel seam appears at any display zoom.
 */
export function BubbleTail({ direction, className }: BubbleTailProps) {
  const isOutgoing = direction === "outgoing";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-0 z-0 block select-none",
        isOutgoing
          ? "-right-[8px] text-bubble-outgoing"
          : "-left-[8px] -scale-x-100 text-bubble-incoming",
        className
      )}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="-1 0 9 13"
        width="9"
        height="13"
        className="block"
      >
        <path
          opacity=".13"
          fill="#000000"
          d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z"
        />
        <path
          fill="currentColor"
          d="M5.188 0H-1v11.193H0l6.467-8.625C7.526 1.156 6.958 0 5.188 0z"
        />
      </svg>
    </span>
  );
}
