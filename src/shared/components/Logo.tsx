import { cn } from "@/shared/lib/utils/cn";

type LogoProps = {
  size?: number;
  className?: string;
};

export function Logo({ size = 32, className }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <rect width="32" height="32" rx="10" fill="var(--color-fill)" />
      <rect
        x="8"
        y="8"
        width="12"
        height="12"
        rx="4"
        fill="var(--color-primary)"
      />
      <rect
        x="14"
        y="14"
        width="12"
        height="12"
        rx="4"
        fill="var(--color-surface)"
        stroke="var(--color-border)"
        strokeWidth="1"
      />
    </svg>
  );
}

export default Logo;
