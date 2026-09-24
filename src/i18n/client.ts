import { ar } from "./dictionaries/ar";
import { en } from "./dictionaries/en";
import { fr } from "./dictionaries/fr";
import type { Locale } from "@/config/i18n";
import type { Dictionary } from "./dictionaries/en";

const dictionaries: Record<Locale, Dictionary> = { en, fr, ar };

export function getClientDictionary(locale: Locale) {
  return dictionaries[locale];
}
