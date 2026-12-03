import { useCallback, useEffect, useRef, useState } from "react";

import type { LivePosition, LiveStatus } from "./types";

function websocketUrl(): string {
  const configured = import.meta.env.VITE_WS_URL;
  if (configured) {
    return configured;
  }
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws/posiciones/`;
}

/**
 * Posiciones de usuarios en vivo mediante Channels.
 *
 * La autenticación viaja en la cookie de sesión de Django (la misma que usa el
 * login de la SPA). No se expone el token en la URL del WebSocket.
 */
export function useLivePositions(enabled: boolean) {
  const [positions, setPositions] = useState<Record<number, LivePosition>>({});
  const [status, setStatus] = useState<LiveStatus>("idle");
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!enabled) {
      setStatus("idle");
      setPositions({});
      return;
    }

    let cancelled = false;
    let retryTimer: number | null = null;
    let retries = 0;

    const connect = () => {
      if (cancelled) {
        return;
      }
      setStatus(retries ? "reconnecting" : "connecting");
      let socket: WebSocket;
      try {
        socket = new WebSocket(websocketUrl());
      } catch {
        setStatus("error");
        return;
      }
      socketRef.current = socket;

      socket.onopen = () => {
        if (cancelled) {
          return;
        }
        retries = 0;
        setStatus("open");
      };

      socket.onmessage = (event) => {
        if (cancelled) {
          return;
        }
        try {
          const message = JSON.parse(event.data as string) as {
            type: string;
            posiciones?: LivePosition[];
            usuario_id?: number;
            nombre?: string;
            lat?: number;
            lng?: number;
            precision_m?: number | null;
            actualizado_en?: string;
            detail?: string;
          };

          if (message.type === "posiciones" && message.posiciones) {
            const next: Record<number, LivePosition> = {};
            for (const position of message.posiciones) {
              next[position.usuario_id] = position;
            }
            setPositions(next);
            return;
          }

          if (
            message.type === "posicion" &&
            message.usuario_id !== undefined &&
            message.lat !== undefined &&
            message.lng !== undefined
          ) {
            setPositions((current) => ({
              ...current,
              [message.usuario_id as number]: {
                usuario_id: message.usuario_id as number,
                nombre: message.nombre ?? "Usuario SIG",
                lat: message.lat as number,
                lng: message.lng as number,
                precision_m: message.precision_m ?? null,
                actualizado_en: message.actualizado_en ?? new Date().toISOString(),
              },
            }));
            return;
          }

          if (
            message.type === "posicion_removida" &&
            message.usuario_id !== undefined
          ) {
            setPositions((current) => {
              const next = { ...current };
              delete next[message.usuario_id as number];
              return next;
            });
          }
        } catch {
          // Un mensaje mal formado no debe tumbar la conexión.
        }
      };

      socket.onclose = (event) => {
        if (cancelled) {
          return;
        }
        if (event.code === 4401) {
          setStatus("error");
          return;
        }
        setStatus("reconnecting");
        retries += 1;
        retryTimer = window.setTimeout(connect, Math.min(1000 * retries, 8000));
      };

      socket.onerror = () => {
        // El cierre del socket decide si se reintenta o si fue un fallo de
        // autenticación (código 4401). No marcar "error" aquí: un fallo
        // transitorio de red debe reconectar, no desactivar la ubicación.
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [enabled]);

  const send = useCallback(
    (lat: number, lng: number, precision_m?: number | null) => {
      const socket = socketRef.current;
      if (socket?.readyState !== WebSocket.OPEN) {
        return false;
      }
      socket.send(
        JSON.stringify({
          type: "posicion",
          lat,
          lng,
          precision_m: precision_m ?? null,
        }),
      );
      return true;
    },
    [],
  );

  return {
    positions: Object.values(positions),
    status,
    send,
  };
}
