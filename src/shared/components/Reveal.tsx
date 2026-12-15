import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/shared/lib/utils/cn";

function scrollParent(node: HTMLElement) {
  let parent = node.parentElement;

  while (parent) {
    const { overflowY } = getComputedStyle(parent);

    if (overflowY === "auto" || overflowY === "scroll") {
      return parent;
    }

    parent = parent.parentElement;
  }

  return null;
}

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"pending" | "initial" | "shown">("pending");

  useLayoutEffect(() => {
    const node = ref.current;

    if (!node) {
      return;
    }

    const root = scrollParent(node);
    const bounds = root
      ? root.getBoundingClientRect()
      : { top: 0, bottom: window.innerHeight };
    const rect = node.getBoundingClientRect();

    if (rect.top < bounds.bottom * 0.92 && rect.bottom > bounds.top) {
      setMode("initial");
    }
  }, []);

  useEffect(() => {
    const node = ref.current;

    if (!node || mode !== "pending") {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMode("shown");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) {
          return;
        }

        setMode("shown");
        observer.disconnect();
      },
      {
        root: scrollParent(node),
        rootMargin: "0px 0px -8% 0px",
        threshold: 0.15,
      },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [mode]);

  return (
    <div
      ref={ref}
      data-initial={mode === "initial" || undefined}
      data-shown={mode === "shown" || undefined}
      className={cn("reveal", className)}
      style={{ transitionDelay: mode === "shown" ? `${delay}ms` : undefined }}
    >
      {children}
    </div>
  );
}
