import Image from "next/image";
import type { ReactElement, ReactNode } from "react";
import icon from "@/public/icons/icon-192.png";
import wordmark from "@/assets/wordmark.webp";
import styles from "./AppHeader.module.css";

export type ConnectionStatus = "connected" | "connecting" | "offline";

export interface AppHeaderProps {
  /** Verbundener Fernseher; ohne: nur die Marke */
  tv?: string;
  status?: ConnectionStatus;
  /** Rechts im Kopf, z. B. „Trennen“ */
  action?: ReactNode;
}

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  connected: "Verbunden",
  connecting: "Verbinde …",
  offline: "Nicht verbunden",
};

export function AppHeader({ tv, status = "connected", action }: AppHeaderProps): ReactElement {
  return (
    <header className={styles.header}>
      {tv === undefined ? (
        <Image className={styles.wordmark} src={wordmark} alt="ColinTV Remote" priority />
      ) : (
        <div className={styles.tv}>
          <Image className={styles.icon} src={icon} alt="" />
          <div className={styles.tvText}>
            <p className={styles.tvName}>{tv}</p>
            <p className={styles.status} data-status={status}>
              <span className={styles.dot} aria-hidden="true" />
              {STATUS_LABELS[status]}
            </p>
          </div>
        </div>
      )}
      {action ? <div className={styles.action}>{action}</div> : null}
    </header>
  );
}
