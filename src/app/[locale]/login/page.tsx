import type { Metadata } from "next";

import type { Locale } from "@/config/i18n";
import { LoginForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<{ callbackUrl?: string }> }) {
  const { locale } = await params; const { callbackUrl } = await searchParams;
  return <div className="container-shell flex min-h-[75vh] items-center justify-center py-10"><LoginForm locale={locale} callbackUrl={callbackUrl ?? `/${locale}`} /></div>;
}
