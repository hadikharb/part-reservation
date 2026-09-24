import type { Metadata } from "next";

import type { Locale } from "@/config/i18n";
import { ResetPasswordForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<{ token?: string }> }) { const { locale } = await params; const { token } = await searchParams; if (!token) return <div className="container-shell py-16 text-center">Invalid reset link.</div>; return <div className="container-shell flex min-h-[75vh] items-center justify-center py-10"><ResetPasswordForm locale={locale} token={token} /></div>; }
