import "server-only";

import { ar } from "./dictionaries/ar";
import { en } from "./dictionaries/en";
import { fr } from "./dictionaries/fr";
import type { Locale } from "@/config/i18n";

const dictionaries = { en, fr, ar } as const;

export async function getDictionary(locale: Locale) {
  return dictionaries[locale];
}

export type { Dictionary } from "./dictionaries/en";
