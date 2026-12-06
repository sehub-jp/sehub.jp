import { Button as ButtonPrimitive } from "@ui-sdk/react/button";
import type { ComponentProps } from "react";
import { cn } from "./cn";

type Variant = "primary" | "outline" | "ghost";

const base =
  "inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 " +
  "disabled:opacity-50 aria-disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300",
  outline:
    "border border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800",
  ghost: "hover:bg-neutral-100 dark:hover:bg-neutral-800",
};

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof ButtonPrimitive> & { variant?: Variant }) {
  return <ButtonPrimitive className={cn(base, variants[variant], className as string)} {...props} />;
}
