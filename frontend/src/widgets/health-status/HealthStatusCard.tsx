import { useCallback, useEffect, useRef, useState } from "react";

import { fetchHealth } from "@/entities/health";
import type { HealthResponse } from "@/entities/health";
import { env } from "@/shared/config/env";

type Phase = "loading" | "online" | "degraded" | "offline";

interface HealthState {
  phase: Phase;
  data: HealthResponse | null;
  message: string | null;
  updatedAt: Date | null;
}

const INITIAL_STATE: HealthState = {
  phase: "loading",
  data: null,
  message: null,
  updatedAt: null,
};

const PHASE_STYLES: Record<
  Phase,
  { label: string; badge: string; dot: string }
> = {
  loading: {
    label: "Consultando…",
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
    dot: "bg-slate-400",
  },
  online: {
    label: "Operativo",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  degraded: {
    label: "Degradado",
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  offline: {
    label: "Sin conexión",
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
  },
};

const TIME_FORMAT = new Intl.DateTimeFormat("es-BO", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function formatTime(date: Date | null): string {
  return date ? TIME_FORMAT.format(date) : "—";
}

function CheckRow({
  label,
  value,
  status,
  title,
}: {
  label: string;
  value: string;
  status: "ok" | "error" | "unknown";
  title?: string;
}) {
  const dotColor =
    status === "ok"
      ? "bg-emerald-500"
      : status === "error"
        ? "bg-rose-500"
        : "bg-slate-300";

  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-2.5 last:border-b-0">
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
        <span>{label}</span>
      </div>
      <span
        title={title}
        className="max-w-[210px] text-right text-sm font-medium break-words text-slate-800"
      >
        {value}
      </span>
    </div>
  );
}

export function HealthStatusCard() {
  const [state, setState] = useState<HealthState>(INITIAL_STATE);
  const [refreshing, setRefreshing] = useState(false);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestRef.current;
    setRefreshing(true);

    const snapshot = await fetchHealth();
    if (requestId !== requestRef.current) {
      return;
    }

    const phase: Phase = snapshot.data
      ? snapshot.data.status === "ok"
        ? "online"
        : "degraded"
      : "offline";

    setState({
      phase,
      data: snapshot.data,
      message: snapshot.error,
      updatedAt: new Date(),
    });
    setRefreshing(false);
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => {
      void load();
    }, env.healthPollMs);

    return () => {
      requestRef.current += 1;
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [load]);

  const phaseStyle = PHASE_STYLES[state.phase];
  const database = state.data?.checks.database;
  const postgis = state.data?.checks.postgis;

  const databaseStatus = database ? database.status : "unknown";
  const postgisStatus = postgis ? postgis.status : "unknown";

  const databaseValue =
    database?.status === "ok"
      ? `Conectada${
          database.latency_ms !== undefined
            ? ` · ${database.latency_ms.toFixed(1)} ms`
            : ""
        }`
      : (database?.error ?? "Sin datos");

  const postgisValue =
    postgis?.status === "ok"
      ? (postgis.version?.split(" ")[0] ?? "Disponible")
      : (postgis?.error ?? "Sin datos");

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
            Servicios
          </p>
          <h2 className="mt-0.5 text-base font-semibold text-slate-900">
            Estado del sistema
          </h2>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={refreshing}
          className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 text-slate-500 transition hover:border-teal-300 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Actualizar estado del sistema"
          title="Actualizar ahora"
        >
          <RefreshIcon className={refreshing ? "animate-spin" : ""} />
        </button>
      </header>

      <div className="px-5 py-4">
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${phaseStyle.badge}`}
          aria-live="polite"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${phaseStyle.dot} ${
              state.phase === "online" ? "animate-pulse" : ""
            }`}
          />
          {phaseStyle.label}
        </div>

        <dl className="mt-4">
          <CheckRow
            label="API"
            value={
              state.data
                ? `${state.data.service} · v${state.data.version}`
                : "orienta-uagrm-api"
            }
            status={state.data ? "ok" : "unknown"}
          />
          <CheckRow
            label="PostgreSQL"
            value={databaseValue}
            status={databaseStatus}
          />
          <CheckRow
            label="PostGIS"
            value={postgisValue}
            status={postgisStatus}
            title={postgis?.version}
          />
        </dl>

        {state.message ? (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
            {state.message}
          </p>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span>
            Actualizado:{" "}
            <span className="font-medium text-slate-600">
              {formatTime(state.updatedAt)}
            </span>
          </span>
          <code className="rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
            {env.apiBaseUrl}/health/
          </code>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Consulta automática cada {Math.round(env.healthPollMs / 1000)} s · WGS84
        </p>
      </div>
    </section>
  );
}

function RefreshIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 ${className}`}
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}
