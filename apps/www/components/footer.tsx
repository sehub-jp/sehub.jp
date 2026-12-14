import { SiteFooter } from "@sehub/ui/site-footer";
import { ThemeToggle } from "@sehub/ui/theme-toggle";
import { site } from "./site";

export function Footer() {
  return <SiteFooter copyright={new URL(site.url).host} themeToggle={<ThemeToggle />} />;
}
