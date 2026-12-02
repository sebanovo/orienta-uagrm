export type HealthStatus = "ok" | "degraded";

export interface HealthCheck {
  status: "ok" | "error" | "unknown";
  latency_ms?: number;
  version?: string;
  error?: string;
}

export interface HealthResponse {
  status: HealthStatus;
  service: string;
  version: string;
  timestamp: string;
  checks: {
    database: HealthCheck;
    postgis: HealthCheck;
  };
}
