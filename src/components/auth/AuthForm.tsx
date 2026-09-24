"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import type { Locale } from "@/config/i18n";
import { getClientDictionary } from "@/i18n/client";
import { Button, LinkButton } from "@/components/ui/button";
import { FieldError, FormMessage, Input } from "@/components/ui/form";
import { Card } from "@/components/ui/primitives";
import { localePath } from "@/components/layout/path";
import {
  forgotPasswordAction,
  initialAuthState,
  loginAction,
  registerAction,
  resetPasswordAction,
} from "@/modules/auth/actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button className="w-full" type="submit" disabled={pending}>{pending ? "…" : label}</Button>;
}

function AuthError({ message, locale }: { message?: string; locale: Locale }) {
  if (!message) return null;
  const t = getClientDictionary(locale);
  const known: Record<string, string> = { "auth.invalidCredentials": t["auth.invalidCredentials"], "auth.emailInUse": t["auth.emailInUse"], "common.error": t["common.error"] };
  return <p className="rounded-xl bg-[#fff0f0] px-3 py-2 text-sm text-[var(--danger)]" role="alert">{known[message] ?? message}</p>;
}

export function LoginForm({ locale, callbackUrl = "/" }: { locale: Locale; callbackUrl?: string }) {
  const t = getClientDictionary(locale);
  const [state, action] = useActionState(loginAction, initialAuthState);
  return <Card className="mx-auto w-full max-w-md p-6 sm:p-8">
    <div className="mb-7"><p className="eyebrow mb-2">{t["app.name"]}</p><h1 className="text-2xl font-black tracking-tight">{t["auth.signInTitle"]}</h1><p className="mt-2 text-sm text-muted">{t["auth.signInSubtitle"]}</p></div>
    <AuthError message={state.message} locale={locale} />
    {state.status === "success" && <FormMessage>{state.message}</FormMessage>}
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <div><label className="label" htmlFor="email">{t["auth.email"]}</label><Input id="email" name="email" type="email" autoComplete="email" required /><FieldError>{state.fieldErrors?.email?.[0]}</FieldError></div>
      <div><div className="flex items-center justify-between"><label className="label" htmlFor="password">{t["auth.password"]}</label><Link href={localePath(locale, "/forgot-password")} className="mb-1 text-xs font-bold text-[var(--brand)]">{t["auth.forgot"]}</Link></div><Input id="password" name="password" type="password" autoComplete="current-password" required /><FieldError>{state.fieldErrors?.password?.[0]}</FieldError></div>
      <Submit label={t["common.signIn"]} />
    </form>
    <p className="mt-6 text-center text-sm text-muted">{t["auth.noAccount"]} <Link href={localePath(locale, "/register")} className="font-extrabold text-[var(--brand)]">{t["common.getStarted"]}</Link></p>
  </Card>;
}

export function RegisterForm({ locale }: { locale: Locale }) {
  const t = getClientDictionary(locale);
  const [state, action] = useActionState(registerAction, initialAuthState);
  return <Card className="mx-auto w-full max-w-lg p-6 sm:p-8">
    <div className="mb-7"><p className="eyebrow mb-2">{t["app.name"]}</p><h1 className="text-2xl font-black tracking-tight">{t["auth.registerTitle"]}</h1><p className="mt-2 text-sm text-muted">{t["auth.registerSubtitle"]}</p></div>
    <AuthError message={state.message} locale={locale} />
    <form action={action} className="mt-5 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="name">{t["auth.name"]}</label><Input id="name" name="name" autoComplete="name" required /><FieldError>{state.fieldErrors?.name?.[0]}</FieldError></div><div><label className="label" htmlFor="phone">{t["auth.phone"]} <span className="font-normal text-muted">({t["common.optional"]})</span></label><Input id="phone" name="phone" type="tel" autoComplete="tel" /></div></div>
      <div><label className="label" htmlFor="email">{t["auth.email"]}</label><Input id="email" name="email" type="email" autoComplete="email" required /><FieldError>{state.fieldErrors?.email?.[0]}</FieldError></div>
      <div><label className="label" htmlFor="password">{t["auth.password"]}</label><Input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required /><p className="mt-1 text-xs text-muted">10+ characters, upper/lowercase and a number.</p><FieldError>{state.fieldErrors?.password?.[0]}</FieldError></div>
      <div><label className="label" htmlFor="city">{t["common.city"]}</label><Input id="city" name="city" placeholder="Tunis" /></div>
      <fieldset><legend className="label">{t["auth.accountType"]}</legend><div className="grid grid-cols-2 gap-2"><label className="cursor-pointer rounded-xl border border-[var(--line)] p-3 has-[:checked]:border-[var(--brand)] has-[:checked]:bg-[var(--brand-soft)]"><input type="radio" name="role" value="CUSTOMER" defaultChecked className="me-2 accent-[var(--brand)]" />{t["auth.hire"]}</label><label className="cursor-pointer rounded-xl border border-[var(--line)] p-3 has-[:checked]:border-[var(--brand)] has-[:checked]:bg-[var(--brand-soft)]"><input type="radio" name="role" value="PROVIDER" className="me-2 accent-[var(--brand)]" />{t["auth.provide"]}</label></div></fieldset>
      <Submit label={t["common.getStarted"]} />
    </form>
    <p className="mt-6 text-center text-sm text-muted">{t["auth.hasAccount"]} <Link href={localePath(locale, "/login")} className="font-extrabold text-[var(--brand)]">{t["common.signIn"]}</Link></p>
  </Card>;
}

export function ForgotPasswordForm({ locale }: { locale: Locale }) {
  const t = getClientDictionary(locale);
  const [state, action] = useActionState(forgotPasswordAction, initialAuthState);
  return <Card className="mx-auto w-full max-w-md p-6 sm:p-8"><h1 className="text-2xl font-black">{t["auth.forgotTitle"]}</h1><p className="mt-2 text-sm text-muted">{t["auth.forgotBody"]}</p><div className="mt-5">{state.message && <FormMessage error={state.status === "error"}>{state.message}</FormMessage>}</div><form action={action} className="mt-5 space-y-4"><div><label className="label" htmlFor="email">{t["auth.email"]}</label><Input id="email" name="email" type="email" required /></div><Submit label={t["common.submit"]} /></form><Link href={localePath(locale, "/login")} className="mt-6 block text-center text-sm font-bold text-[var(--brand)]">{t["common.back"]}</Link></Card>;
}

export function ResetPasswordForm({ locale, token }: { locale: Locale; token: string }) {
  const t = getClientDictionary(locale);
  const [state, action] = useActionState(resetPasswordAction, initialAuthState);
  return <Card className="mx-auto w-full max-w-md p-6 sm:p-8"><h1 className="text-2xl font-black">{t["auth.resetTitle"]}</h1><div className="mt-5">{state.message && <FormMessage error={state.status === "error"}>{state.message}</FormMessage>}</div><form action={action} className="mt-5 space-y-4"><input type="hidden" name="token" value={token} /><div><label className="label" htmlFor="password">{t["auth.password"]}</label><Input id="password" name="password" type="password" minLength={10} required /></div><div><label className="label" htmlFor="confirmPassword">{t["auth.password"]}</label><Input id="confirmPassword" name="confirmPassword" type="password" minLength={10} required /></div><Submit label={t["common.confirm"]} /></form>{state.status === "success" && <LinkButton href={localePath(locale, "/login")} variant="secondary" className="mt-5 w-full">{t["common.signIn"]}</LinkButton>}</Card>;
}
