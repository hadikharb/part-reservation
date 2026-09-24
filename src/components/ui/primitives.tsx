import type { HTMLAttributes, ReactNode } from "react";

import { cn, initials } from "@/lib/utils";

export function Card({ className, children, ...props }: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return <section className={cn("card", className)} {...props}>{children}</section>;
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "green" | "orange" | "red" | "blue"; className?: string }) {
  const tones = {
    neutral: "bg-[#f0f3f1] text-[#53615a]",
    green: "bg-[var(--brand-soft)] text-[var(--brand-dark)]",
    orange: "bg-[#fff3df] text-[#9a5b09]",
    red: "bg-[#fff0f0] text-[var(--danger)]",
    blue: "bg-[#eaf2ff] text-[#245da8]",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold", tones[tone], className)}>{children}</span>;
}

export function Avatar({ name, src, size = "md", className }: { name: string; src?: string | null; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const sizes = { sm: "h-8 w-8 text-[10px]", md: "h-10 w-10 text-xs", lg: "h-14 w-14 text-sm", xl: "h-20 w-20 text-lg" };
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={cn("shrink-0 rounded-full object-cover ring-2 ring-white", sizes[size], className)} src={src} alt={name} />
  ) : (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] font-extrabold text-[var(--brand-dark)] ring-2 ring-white", sizes[size], className)}>{initials(name)}</span>
  );
}

export function Rating({ value, count, label, className }: { value: number; count?: number; label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)} aria-label={`${value.toFixed(1)} ${label ?? "out of 5"}`}>
      <span className="text-[var(--accent)]" aria-hidden="true">★</span>
      <span className="font-bold text-[var(--foreground)]">{Number(value).toFixed(1)}</span>
      {typeof count === "number" && <span className="text-muted">({count})</span>}
    </span>
  );
}

export function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px bg-[var(--line)]", className)} />;
}
