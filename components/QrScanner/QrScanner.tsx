"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactElement } from "react";
import { createQrDetector } from "@/lib/browser";
import { Button } from "../Button/Button";
import { Spinner } from "../Spinner/Spinner";
import styles from "./QrScanner.module.css";

export interface QrScannerProps {
  /** Inhalt des ersten QR-Codes von ColinTV */
  onResult: (text: string) => void;
  onClose: () => void;
}

const SCAN_EVERY_MS = 200;

function cameraError(err: unknown): string {
  if (err instanceof DOMException && (err.name === "NotAllowedError" || err.name === "SecurityError")) {
    return "Kein Zugriff auf die Kamera. Bitte in den Browser-Einstellungen erlauben – oder einfach den Zahlencode eingeben.";
  }
  return "Die Kamera lässt sich nicht starten. Bitte den Zahlencode eingeben.";
}

/** Kamera-Scanner für den QR-Code im Kopplungsdialog von ColinTV (nur mit BarcodeDetector). */
export default function QrScanner({ onResult, onClose }: QrScannerProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const report = useEffectEvent((text: string) => onResult(text));

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer = 0;

    const scan = (el: HTMLVideoElement, detect: (source: HTMLVideoElement) => Promise<string | null>): void => {
      if (stopped) return;
      detect(el)
        .then((text) => {
          if (stopped) return;
          if (text) {
            stopped = true;
            report(text);
          } else {
            timer = window.setTimeout(() => scan(el, detect), SCAN_EVERY_MS);
          }
        })
        .catch(() => {
          if (!stopped) timer = window.setTimeout(() => scan(el, detect), SCAN_EVERY_MS);
        });
    };

    createQrDetector()
      .then(async (detector) => {
        if (!detector) throw new Error("Dieser Browser kann keine QR-Codes erkennen. Bitte den Zahlencode eingeben.");
        const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }).catch((err: unknown) => {
          throw new Error(cameraError(err));
        });
        if (stopped) {
          for (const track of media.getTracks()) track.stop();
          return;
        }
        stream = media;
        const el = video.current;
        if (!el) return;
        el.srcObject = media;
        await el.play();
        if (stopped) return;
        setReady(true);
        scan(el, async (source) => {
          if (source.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;
          const codes = await detector.detect(source);
          return codes.find((c) => c.rawValue.includes("#pair="))?.rawValue ?? null;
        });
      })
      .catch((err: unknown) => {
        if (!stopped) setError(err instanceof Error ? err.message : cameraError(err));
      });

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      if (stream) for (const track of stream.getTracks()) track.stop();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label="QR-Code scannen"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className={styles.viewport}>
        <video ref={video} className={styles.video} muted playsInline aria-hidden="true" />
        {error ? null : <span className={styles.frame} aria-hidden="true" />}
        {!ready && !error ? (
          <span className={styles.loading}>
            <Spinner size="lg" label="Kamera startet" />
          </span>
        ) : null}
      </div>
      <div className={styles.footer}>
        <p className={error ? styles.error : styles.text} role={error ? "alert" : undefined}>
          {error ?? "Halte die Kamera auf den QR-Code in ColinTV."}
        </p>
        <Button variant="secondary" icon="close" block autoFocus onClick={onClose}>
          Schließen
        </Button>
      </div>
    </dialog>
  );
}
