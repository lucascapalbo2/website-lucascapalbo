import { type ComponentProps } from "react";
import { cn } from "@/shared/lib/utils/cn";

function Input({ className, type, ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex min-h-11 w-full rounded-[var(--radius-md)] border border-border bg-fill px-4 py-2 text-[15px] text-foreground transition-colors placeholder:text-muted focus-visible:border-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
