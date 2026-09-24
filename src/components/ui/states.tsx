import type { ReactNode } from "react";

import { Button } from "./button";

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return <div className="flex items-center justify-center py-16 text-sm text-muted" role="status">{label}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cnSkeleton(className)} aria-hidden="true" />;
}

function cnSkeleton(className?: string) {
  return `skeleton ${className ?? "h-5 w-full"}`;
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line)] bg-white px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-2xl">✦</div>
      <h3 className="font-extrabold">{title}</h3>
      {body && <p className="mt-2 max-w-sm text-sm leading-6 text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", body = "Please try again.", onRetry }: { title?: string; body?: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#f4cccc] bg-[#fff8f8] px-6 py-12 text-center" role="alert">
      <h3 className="font-extrabold text-[var(--danger)]">{title}</h3>
      <p className="mt-2 text-sm text-muted">{body}</p>
      {onRetry && <Button className="mt-5" variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
