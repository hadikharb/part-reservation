import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Footer } from "@/components/layout/Footer";
import { BottomNav } from "@/components/layout/BottomNav";
import { Header } from "@/components/layout/Header";
import { ToastProvider } from "@/components/ui/Toast";
import { isLocale, localeDirection, locales, type Locale } from "@/config/i18n";
import { getDictionary } from "@/i18n";
import { getCurrentUser } from "@/modules/auth/session";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : "en";
  const t = await getDictionary(locale);
  return { title: t["app.tagline"], alternates: { languages: { en: "/en", fr: "/fr", ar: "/ar" } } };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw as Locale;
  let role = "CUSTOMER";
  try { role = (await getCurrentUser())?.role ?? "CUSTOMER"; } catch { /* public rendering */ }
  return <ToastProvider><div dir={localeDirection[locale]} lang={locale}>
    <Header locale={locale} />
    <main className="min-h-[calc(100vh-4.5rem)] pb-24 md:pb-10">{children}</main>
    <Footer locale={locale} />
    <BottomNav locale={locale} role={role} />
  </div></ToastProvider>;
}
