"use client";

import dynamic from "next/dynamic";
import { useState, type ReactElement } from "react";
import { canScanQr } from "@/lib/browser";
import { AppHeader } from "../AppHeader/AppHeader";
import { Button } from "../Button/Button";
import { CodeForm } from "../CodeForm/CodeForm";
import { Icon } from "../Icon/Icon";
import { InstallHint } from "../InstallHint/InstallHint";
import styles from "./PairScreen.module.css";

// Kamera-Scanner erst laden, wenn er gebraucht wird.
const QrScanner = dynamic(() => import("../QrScanner/QrScanner"), { ssr: false });

export interface PairScreenProps {
  /** Hinweis aus dem letzten Versuch (z. B. falscher Code) */
  notice: string | null;
  onCode: (code: string) => void;
  onScan: (text: string) => void;
}

/** Erster Start: Handy mit ColinTV koppeln – per QR-Code oder Zahlencode. */
export function PairScreen({ notice, onCode, onScan }: PairScreenProps): ReactElement {
  const [scanning, setScanning] = useState(false);
  const [scanner] = useState(canScanQr);

  return (
    <div className={styles.screen}>
      <AppHeader />
      <main className={styles.main}>
        <div className={styles.intro}>
          <h1 className={styles.title}>Mit ColinTV koppeln</h1>
          <p className={styles.lead}>
            Öffne ColinTV am PC und klicke oben auf <Icon name="remote" size="sm" className={styles.inlineIcon} /> <strong>Handy als Fernbedienung</strong>. Dort stehen ein
            QR-Code und ein Zahlencode.
          </p>
        </div>

        {notice ? (
          <p className={styles.notice} role="alert">
            <Icon name="alert" size="sm" className={styles.noticeIcon} />
            <span>{notice}</span>
          </p>
        ) : null}

        <div className={styles.card}>
          <CodeForm onSubmit={onCode} />
          <p className={styles.or}>
            <span>oder</span>
          </p>
          {scanner ? (
            <Button icon="qr" block onClick={() => setScanning(true)}>
              QR-Code scannen
            </Button>
          ) : (
            <p className={styles.scanHint}>
              <Icon name="qr" className={styles.scanIcon} />
              <span>Den QR-Code einfach mit der Kamera des Handys scannen – die Fernbedienung öffnet sich dann von selbst.</span>
            </p>
          )}
        </div>

        <p className={styles.footnote}>Handy und PC sollten im selben WLAN sein. Die Tasten gehen direkt vom Handy an ColinTV.</p>

        <InstallHint />
      </main>

      {scanning ? (
        <QrScanner
          onClose={() => setScanning(false)}
          onResult={(text) => {
            setScanning(false);
            onScan(text);
          }}
        />
      ) : null}
    </div>
  );
}
