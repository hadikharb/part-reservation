import { LoadingBlock, Skeleton } from "@/components/ui/states";

export default function Loading() {
  return <div className="container-shell py-10"><div className="h-8 w-48 skeleton" /><div className="mt-4 h-14 w-full max-w-2xl skeleton" /><div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /><Skeleton className="h-40" /></div><LoadingBlock /></div>;
}
