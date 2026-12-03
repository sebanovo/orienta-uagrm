import type { ComponentProps } from "react";

import { Icon } from "./Icon";
import type { IconName } from "./iconos";

interface IconButtonProps extends Omit<ComponentProps<"button">, "children"> {
  icon: IconName;
  label: string;
}

export function IconButton({
  icon,
  label,
  className = "",
  ...props
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors hover:bg-surface-low ${className}`}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}
