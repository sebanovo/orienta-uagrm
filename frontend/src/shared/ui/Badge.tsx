import type { ReactNode } from "react";

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex w-fit items-center rounded-full bg-brand-crimson-soft px-2.5 py-1 text-xs font-semibold text-brand-crimson">
      {children}
    </span>
  );
}
