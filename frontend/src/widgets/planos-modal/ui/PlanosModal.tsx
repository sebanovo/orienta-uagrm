import type { Modelo3D } from "@/entities/map";
import { cn } from "@/shared/lib/cn";
import { Modal } from "@/shared/ui/Modal";

import { LienzoPlano } from "./LienzoPlano";

interface PlanosModalProps {
  open: boolean;
  onClose: () => void;
  modelo: Modelo3D | undefined;
  index: number;
  setIndex: (value: number) => void;
}

export function PlanosModal({
  open,
  onClose,
  modelo,
  index,
  setIndex,
}: PlanosModalProps) {
  if (!modelo || !modelo.planos.length) {
    return null;
  }
  const plano = modelo.planos[index] ?? modelo.planos[0];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Planos del Edificio FUP"
      subtitle={modelo.planos.map((item) => item.nivel).join(" · ")}
      size="lg"
    >
      <div className="p-4">
        <div role="group" aria-label="Piso" className="mb-3 flex flex-wrap gap-2">
          {modelo.planos.map((item, itemIndex) => (
            <button
              type="button"
              key={item.nivel}
              aria-pressed={itemIndex === index}
              onClick={() => setIndex(itemIndex)}
              className={cn(
                "rounded-xl px-3 py-2 text-xs font-semibold transition",
                itemIndex === index
                  ? "bg-blue-700 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200",
              )}
            >
              {item.nivel}
            </button>
          ))}
        </div>
        <LienzoPlano
          key={plano.archivo}
          archivo={plano.archivo}
          nombre={plano.nivel}
        />
      </div>
    </Modal>
  );
}
