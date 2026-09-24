import type { Metadata } from "next";

import type { Locale } from "@/config/i18n";
import { RegisterForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage({ params }: { params: Promise<{ locale: Locale }> }) { const { locale } = await params; return <div className="container-shell flex min-h-[75vh] items-center justify-center py-10"><RegisterForm locale={locale} /></div>; }
