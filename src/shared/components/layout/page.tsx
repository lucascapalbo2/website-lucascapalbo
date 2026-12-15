import { type ReactNode } from "react";
import { cn } from "@/shared/lib/utils/cn";
import { layout } from "@/shared/theme/layout";

export function PageStack({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("flex flex-col gap-6", className)}
      style={{ maxWidth: layout.maxContentWidth }}
    >
      {children}
    </div>
  );
}

export function PageHeader({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-1">{children}</div>;
}

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="m-0 text-[2rem] font-semibold leading-[1.1] tracking-[-0.022em] text-foreground">
      {children}
    </h1>
  );
}

export function PageSubtitle({ children }: { children: ReactNode }) {
  return <p className="m-0 text-[15px] leading-relaxed text-muted">{children}</p>;
}

export function SurfaceCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-border bg-surface p-5 shadow-sm">
      {children}
    </div>
  );
}

export function SurfaceCardTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="m-0 mb-2 text-lg font-semibold tracking-tight text-foreground">
      {children}
    </h2>
  );
}

export function SurfaceCardBody({ children }: { children: ReactNode }) {
  return <p className="m-0 text-[15px] leading-relaxed text-muted">{children}</p>;
}
