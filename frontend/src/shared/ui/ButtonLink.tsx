import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface ButtonLinkProps {
  to: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function ButtonLink({
  to,
  children,
  className = "inline-flex",
  onClick,
}: ButtonLinkProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`items-center justify-center gap-2 rounded-xl bg-primary-container px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary ${className}`}
    >
      {children}
    </Link>
  );
}
