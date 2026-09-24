import type { Locale } from "@/config/i18n";

export function localePath(locale: Locale, path = "/") {
  return `/${locale}${path === "/" ? "" : path}`;
}
