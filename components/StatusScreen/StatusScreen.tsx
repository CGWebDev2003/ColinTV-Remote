import type { ReactElement, ReactNode } from "react";
import { AppHeader } from "../AppHeader/AppHeader";
import { Icon } from "../Icon/Icon";
import { Spinner } from "../Spinner/Spinner";
import styles from "./StatusScreen.module.css";

export interface StatusScreenProps {
  /** busy: Verbindungsaufbau · problem: etwas klappt nicht */
  tone: "busy" | "problem";
  title: string;
  children?: ReactNode;
  /** Kurze Prüfliste unter dem Text */
  hints?: string[];
  actions: ReactNode;
}

/** Ganzer Bildschirm für „Verbinde …“ und „Nicht erreichbar“. */
export function StatusScreen({ tone, title, children, hints, actions }: StatusScreenProps): ReactElement {
  return (
    <div className={styles.screen}>
      <AppHeader />
      <main className={styles.main}>
        <div className={styles.symbol} data-tone={tone}>
          {tone === "busy" ? <Spinner size="lg" /> : <Icon name="alert" size="lg" />}
        </div>
        <h1 className={styles.title} aria-live="polite">
          {title}
        </h1>
        {children ? <div className={styles.text}>{children}</div> : null}
        {hints && hints.length > 0 ? (
          <ul className={styles.hints}>
            {hints.map((hint) => (
              <li key={hint} className={styles.hint}>
                <Icon name="check" size="sm" className={styles.hintIcon} />
                {hint}
              </li>
            ))}
          </ul>
        ) : null}
        <div className={styles.actions}>{actions}</div>
      </main>
    </div>
  );
}
