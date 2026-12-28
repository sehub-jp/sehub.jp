import { createColorScheme, createLocalStorage } from "@ui-sdk/core";

/** ライト / ダーク / システム。最初の描画の前に、<html> の `data-color-scheme` として反映される。 */
export const colorScheme = createColorScheme({
  storage: createLocalStorage("theme"),
  global: true,
});
