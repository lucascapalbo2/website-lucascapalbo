import { type HTMLAttributes } from "react";
import { cn } from "@/shared/lib/utils/cn";

export default function Text({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-[15px] leading-relaxed text-muted", className)}
      {...props}
    />
  );
}
