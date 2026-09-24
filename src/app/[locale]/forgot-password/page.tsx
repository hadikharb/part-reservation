import type { Metadata } from "next";

import type { Locale } from "@/config/i18n";
import { ForgotPasswordForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPasswordPage({ params }: { params: Promise<{ locale: Locale }> }) { const { locale } = await params; return <div className="container-shell flex min-h-[75vh] items-center justify-center py-10"><ForgotPasswordForm locale={locale} /></div>; }
