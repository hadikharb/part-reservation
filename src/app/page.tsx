import { redirect } from "next/navigation";

import { defaultLocale, isLocale } from "@/config/i18n";

export default async function RootPage() {
  const preferred = process.env.DEFAULT_LOCALE ?? defaultLocale;
  redirect(`/${isLocale(preferred) ? preferred : defaultLocale}`);
}
