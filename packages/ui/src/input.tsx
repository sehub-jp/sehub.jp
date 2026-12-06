import { Input as InputPrimitive } from "@ui-sdk/react/input";
import type { ComponentProps } from "react";
import { cn } from "./cn";

export function Input({ className, ...props }: ComponentProps<typeof InputPrimitive>) {
  return (
    <InputPrimitive
      className={cn(
        "h-9 w-full rounded-md border border-neutral-300 bg-transparent px-3 text-sm outline-none " +
          "placeholder:text-neutral-400 focus-visible:border-neutral-900 dark:border-neutral-700 dark:focus-visible:border-neutral-100",
        className as string,
      )}
      {...props}
    />
  );
}
