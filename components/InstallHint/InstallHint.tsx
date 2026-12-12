"use client";

import { useState, useSyncExternalStore, type ReactElement } from "react";
import { isIos, isStandalone } from "@/lib/browser";
import { canPromptInstall, promptInstall, subscribeInstallPrompt } from "@/lib/install";
import { Button } from "../Button/Button";
import { Icon } from "../Icon/Icon";
import styles from "./InstallHint.module.css";

const DISMISSED_KEY = "colintv-remote:install-hint";

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "dismissed";
  } catch {
    return false;
  }
}

/** Hinweis, die Fernbedienung auf den Home-Bildschirm zu legen (nur im Browser-Tab, nicht in der installierten App). */
export function InstallHint(): ReactElement | null {
  const [hidden, setHidden] = useState(() => isStandalone() || wasDismissed());
  const [ios] = useState(isIos);
  const [installing, setInstalling] = useState(false);
  const canPrompt = useSyncExternalStore(subscribeInstallPrompt, canPromptInstall, () => false);

  if (hidden || (!canPrompt && !ios)) return null;

  const dismiss = (): void => {
    setHidden(true);
    try {
      localStorage.setItem(DISMISSED_KEY, "dismissed");
    } catch {
      // ohne Speicher eben nur für diese Sitzung
    }
  };

  const install = (): void => {
    setInstalling(true);
    promptInstall()
      .then((installed) => {
        if (installed) setHidden(true);
      })
      .catch(() => undefined)
      .finally(() => setInstalling(false));
  };

  return (
    <aside className={styles.hint} aria-label="App installieren">
      <Icon name="download" className={styles.icon} />
      <div className={styles.body}>
        <p className={styles.title}>Als App auf den Home-Bildschirm</p>
        {canPrompt ? (
          <p className={styles.text}>Dann ist die Fernbedienung mit einem Tipp da – ohne Browserleiste.</p>
        ) : (
          <p className={styles.text}>
            In Safari unten auf <strong>Teilen</strong> tippen und <strong>Zum Home-Bildschirm</strong> wählen. Die App dort einmal mit dem Zahlencode neu koppeln – sie hat
            einen eigenen Speicher.
          </p>
        )}
        <div className={styles.actions}>
          {canPrompt ? (
            <Button variant="primary" icon="download" loading={installing} onClick={install}>
              Installieren
            </Button>
          ) : null}
          <Button variant="ghost" onClick={dismiss}>
            Nicht mehr zeigen
          </Button>
        </div>
      </div>
    </aside>
  );
}
