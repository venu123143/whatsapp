import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface IconButtonProps extends ButtonProps {
  tooltip?: string;
  tooltipSide?: "top" | "right" | "bottom" | "left";
}

export function IconButton({
  tooltip,
  tooltipSide = "bottom",
  variant = "ghost",
  size = "icon",
  children,
  ...props
}: IconButtonProps) {
  const buttonElement = (
    <Button
      type="button"
      variant={variant}
      size={size}
      aria-label={props["aria-label"] ?? tooltip}
      {...props}
    >
      {children}
    </Button>
  );

  if (!tooltip) return buttonElement;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{buttonElement}</TooltipTrigger>
      <TooltipContent side={tooltipSide}>{tooltip}</TooltipContent>
    </Tooltip>
  );
}
