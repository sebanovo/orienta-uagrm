import { LoaderCircle } from "lucide-react";

import { cn } from "@/shared/lib/cn";

export function Spinner({ className }: { className?: string }) {
  return (
    <LoaderCircle
      className={cn("h-5 w-5 animate-spin text-blue-700", className)}
      aria-hidden="true"
    />
  );
}

export function LoadingBlock({
  label = "Cargando información…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white/60 p-8 text-sm text-slate-500",
        className,
      )}
    >
      <Spinner />
      {label}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-xl bg-slate-100", className)}
      aria-hidden="true"
    />
  );
}
