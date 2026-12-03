import { ICONOS } from "./iconos";
import type { IconName } from "./iconos";

interface IconProps {
  name: IconName;
  className?: string;
}

/** Ícono decorativo: el texto accesible lo aporta el control que lo contiene. */
export function Icon({ name, className = "size-5" }: IconProps) {
  const mascara = `url("${ICONOS[name]}") center / contain no-repeat`;
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{ mask: mascara, WebkitMask: mascara }}
    />
  );
}
