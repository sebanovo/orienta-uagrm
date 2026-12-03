import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

import { IconButton } from "./IconButton";

interface ModalProps {
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
  amplio?: boolean;
}

export function Modal({ titulo, onCerrar, children, amplio }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(event) => {
        event.preventDefault();
        onCerrar();
      }}
      className={`m-auto max-h-[94dvh] w-[calc(100%-2rem)] overflow-hidden rounded-2xl bg-surface-lowest text-on-surface shadow-xl backdrop:bg-on-surface/60 ${
        amplio ? "max-w-6xl" : "max-w-md"
      }`}
    >
      <div className="flex max-h-[94dvh] flex-col">
        <header className="flex items-center justify-between gap-2 border-b border-outline-variant py-2 pr-2 pl-5">
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <IconButton icon="close" label="Cerrar" onClick={onCerrar} />
        </header>
        <div className="min-h-0 flex-1 overflow-auto p-5">{children}</div>
      </div>
    </dialog>
  );
}
