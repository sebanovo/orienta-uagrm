import { CATEGORIAS_MAPA } from "@/entities/edificio";
import type { Edificio } from "@/entities/edificio";
import { Badge, Icon } from "@/shared/ui";
import type { IconName } from "@/shared/ui";

interface FichaEdificioProps {
  edificio: Edificio;
  portada: string | null;
  esOrigen: boolean;
  onComoLlegar: () => void;
  onVerPlano: () => void;
  onVer360: () => void;
}

const SECUNDARIO =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-surface-low text-sm font-semibold transition-colors hover:bg-primary-fixed";

export function FichaEdificio({
  edificio,
  portada,
  esOrigen,
  onComoLlegar,
  onVerPlano,
  onVer360,
}: FichaEdificioProps) {
  const categoria = CATEGORIAS_MAPA[edificio.categoria];

  return (
    <div className="flex flex-col gap-4">
      <div
        className="relative grid h-40 place-items-center overflow-hidden rounded-xl text-white"
        style={{ backgroundColor: categoria.color }}
      >
        <Icon name="apartment" className="size-16" />
        {portada ? (
          <img
            src={portada}
            alt={`Vista 360° de ejemplo de ${edificio.nombre}`}
            className="absolute inset-0 size-full object-cover"
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
          />
        ) : null}
        <span className="absolute bottom-2 left-2 rounded-lg bg-surface-lowest px-2.5 py-1 text-xs font-semibold text-on-surface">
          {categoria.nombre}
        </span>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-lg leading-tight font-semibold">
            {edificio.nombre}
          </p>
          <Badge>Datos de ejemplo</Badge>
        </div>
        <p className="mt-1 text-sm text-on-surface-variant">
          {edificio.descripcion}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={esOrigen}
          onClick={onComoLlegar}
          className="col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary-container text-sm font-semibold text-white transition-colors enabled:hover:bg-primary disabled:bg-surface-low disabled:text-on-surface-variant"
        >
          <Icon name="near_me" />
          {esOrigen ? "Punto de partida de las rutas" : "Cómo llegar"}
        </button>
        <button type="button" onClick={onVerPlano} className={SECUNDARIO}>
          <Icon name="architecture" className="size-5 text-primary" />
          Ver plano
        </button>
        <button type="button" onClick={onVer360} className={SECUNDARIO}>
          <Icon name="360" className="size-5 text-primary" />
          Ver 360°
        </button>
      </div>

      <dl className="flex flex-col gap-3 rounded-xl bg-surface-low p-4 text-sm">
        <Dato icono="apartment" termino="Sede" valor={edificio.sede} />
        <Dato icono="schedule" termino="Horario" valor={edificio.horario} />
        <Dato icono="pin_drop" termino="Dirección" valor={edificio.direccion} />
        {edificio.areaM2 === null ? null : (
          <Dato
            icono="square_foot"
            termino="Área calculada del polígono"
            valor={`${Math.round(edificio.areaM2).toLocaleString("es-BO")} m²`}
          />
        )}
      </dl>
    </div>
  );
}

function Dato({
  icono,
  termino,
  valor,
}: {
  icono: IconName;
  termino: string;
  valor: string;
}) {
  return (
    <div>
      <dt className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
        <Icon name={icono} className="size-4" />
        {termino}
      </dt>
      <dd className="pl-6">{valor}</dd>
    </div>
  );
}
