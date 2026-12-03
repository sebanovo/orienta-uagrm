import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SesionState {
  email: string | null;
  iniciar: (email: string) => void;
  cerrar: () => void;
}

/** Sesión simulada en localStorage: no protege nada ni guarda contraseñas. */
export const useSesion = create<SesionState>()(
  persist(
    (set) => ({
      email: null,
      iniciar: (email) => set({ email }),
      cerrar: () => set({ email: null }),
    }),
    { name: "orienta-uagrm-sesion" },
  ),
);
