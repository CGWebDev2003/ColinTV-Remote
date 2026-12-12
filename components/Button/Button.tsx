import type { ButtonHTMLAttributes, ReactElement, ReactNode } from "react";
import { Icon, type IconName } from "../Icon/Icon";
import { Spinner } from "../Spinner/Spinner";
import styles from "./Button.module.css";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: IconName;
  loading?: boolean;
  /** Volle Breite (z. B. im Formular auf dem Handy) */
  block?: boolean;
  children: ReactNode;
}

export function Button({ variant = "secondary", icon, loading = false, block = false, disabled, children, className, type = "button", ...rest }: ButtonProps): ReactElement {
  return (
    <button
      type={type}
      className={[styles.button, styles[variant], block ? styles.block : "", className ?? ""].join(" ")}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner /> : icon ? <Icon name={icon} size="sm" /> : null}
      <span className={styles.label}>{children}</span>
    </button>
  );
}
