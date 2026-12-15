import { type ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-[transform,background-color,opacity] duration-150 ease-out-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] motion-reduce:transition-[background-color,opacity] motion-reduce:active:scale-100",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-surface shadow-sm fine-hover:hover:opacity-90",
        secondary: "bg-fill text-foreground fine-hover:hover:bg-border/40",
        ghost: "text-foreground fine-hover:hover:bg-fill",
        destructive: "text-error fine-hover:hover:bg-error/10",
        outline:
          "border border-border bg-surface text-foreground fine-hover:hover:bg-fill",
        link: "text-foreground underline-offset-4 fine-hover:hover:underline",
      },
      size: {
        default: "min-h-10 px-5",
        sm: "min-h-8 px-3 text-xs",
        lg: "min-h-12 px-6 text-[17px]",
        icon: "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    fullWidth?: boolean;
  };

function Button({
  className,
  variant,
  size,
  fullWidth = false,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        buttonVariants({ variant, size }),
        fullWidth && "w-full",
        className,
      )}
      {...props}
    />
  );
}

export { Button };
