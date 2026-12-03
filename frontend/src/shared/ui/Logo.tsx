import { env } from "@/shared/config/env";

export function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img
        src="/logo-orienta-uagrm.png"
        alt=""
        width={44}
        height={44}
        className={`size-11 ${claro ? "rounded-xl bg-white p-1" : ""}`}
      />
      <span
        className={`text-lg font-bold tracking-tight whitespace-nowrap sm:text-xl ${
          claro ? "text-white" : "text-brand-navy"
        }`}
      >
        {env.appName}
      </span>
    </span>
  );
}
