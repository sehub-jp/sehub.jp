import { createColorScheme, createLocalStorage } from "@ui-sdk/core";

/** Light / dark / system. Applied as `data-color-scheme` on <html> before first paint. */
export const colorScheme = createColorScheme({
  storage: createLocalStorage("theme"),
  global: true,
});
