import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function formatMoney(amount: number, locale = "en") {
  return new Intl.NumberFormat(locale === "ar" ? "ar-TN" : `${locale}-TN`, {
    style: "currency",
    currency: "TND",
    maximumFractionDigits: 3,
  }).format(amount);
}

export function formatDateTime(
  value: Date | string,
  locale = "en",
  timeZone = "Africa/Tunis",
) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : `${locale}-TN`, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(value));
}

export function formatDate(
  value: Date | string,
  locale = "en",
  timeZone = "Africa/Tunis",
) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : `${locale}-TN`, {
    dateStyle: "medium",
    timeZone,
  }).format(new Date(value));
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function absoluteUrl(path: string, origin: string) {
  return new URL(path, origin).toString();
}

export function safeJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
