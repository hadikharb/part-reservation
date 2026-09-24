import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("input", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("input min-h-28 resize-y", className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("input appearance-none", className)} {...props}>{children}</select>;
}

export function FieldError({ children }: { children?: string }) {
  return children ? <p className="mt-1 text-xs font-medium text-[var(--danger)]" role="alert">{children}</p> : null;
}

export function FormMessage({ children, error }: { children?: string; error?: boolean | string }) {
  if (error) return <p className="rounded-xl bg-[#fff0f0] px-3 py-2 text-sm text-[var(--danger)]" role="alert">{typeof error === "string" ? error : children}</p>;
  if (!children) return null;
  return <p className="rounded-xl bg-[var(--brand-soft)] px-3 py-2 text-sm text-[var(--brand-dark)]" role="status">{children}</p>;
}
