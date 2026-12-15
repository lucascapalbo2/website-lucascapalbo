import { Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/utils/cn";

type SpinnerProps = {
  className?: string;
  size?: "sm" | "default" | "lg";
};

const sizeClasses = {
  sm: "size-4",
  default: "size-6",
  lg: "size-8",
} as const;

export function Spinner({ className, size = "default" }: SpinnerProps) {
  return (
    <Loader2
      className={cn(
        "animate-spin text-muted motion-reduce:animate-pulse",
        sizeClasses[size],
        className,
      )}
      aria-hidden="true"
    />
  );
}

export function SpinnerOverlay({ label }: { label?: string }) {
  return (
    <div
      className="flex min-h-[40vh] flex-col items-center justify-center gap-3"
      role="status"
      aria-live="polite"
    >
      <Spinner size="lg" />
      {label ? <span className="text-sm text-muted">{label}</span> : null}
    </div>
  );
}
