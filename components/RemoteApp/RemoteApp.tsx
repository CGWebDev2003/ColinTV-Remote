"use client";

import { useEffect, useState, useSyncExternalStore, type ReactElement } from "react";
import { RemoteController } from "@/lib/controller";
import { deviceName } from "@/lib/pairing";
import { parsePairingHash } from "@/lib/protocol";
import { Button } from "../Button/Button";
import { PairScreen } from "../PairScreen/PairScreen";
import { RemoteControl } from "../RemoteControl/RemoteControl";
import { StatusScreen } from "../StatusScreen/StatusScreen";

/**
 * Kopplung aus dem QR-Code (`/#pair=<raum>.<code>`): einmal beim Laden lesen und aus der Adresse entfernen,
 * damit der Code nicht in Verlauf oder Lesezeichen landet.
 */
function takePairingFromUrl(): { room: string; code: string } | null {
  const pair = parsePairingHash(window.location.hash);
  if (window.location.hash.startsWith("#pair=")) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  return pair;
}

// Dieses Modul wird nur im Browser geladen (next/dynamic mit ssr: false).
const initialPairing = typeof window === "undefined" ? null : takePairingFromUrl();

const OFFLINE_HINTS = ["ColinTV ist am PC geöffnet", "Handy und PC sind im selben WLAN", "Unter Einstellungen › Fernbedienung ist dieses Handy noch eingetragen"];

export default function RemoteApp(): ReactElement {
  const [controller] = useState(() => new RemoteController(deviceName(navigator.userAgent), initialPairing));
  const { phase, state, channels } = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);

  useEffect(() => {
    controller.start();
    const wake = (): void => {
      if (document.visibilityState === "visible") controller.wake();
    };
    // QR-Code gescannt, während die App schon offen ist: Der Browser ändert dann nur das Fragment.
    const onHash = (): void => {
      if (!window.location.hash.startsWith("#pair=")) return;
      const link = window.location.href;
      takePairingFromUrl();
      controller.pairWithScan(link);
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    window.addEventListener("hashchange", onHash);
    return () => {
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      window.removeEventListener("hashchange", onHash);
      controller.dispose();
    };
  }, [controller]);

  if (phase.kind === "unpaired") {
    return <PairScreen notice={phase.notice} onCode={(code) => void controller.pairWithCode(code)} onScan={(text) => controller.pairWithScan(text)} />;
  }

  if (phase.kind === "connecting" && (phase.pairing || !state)) {
    return (
      <StatusScreen
        tone="busy"
        title={phase.pairing ? "Kopple mit ColinTV …" : `Verbinde mit ${phase.tv ?? "ColinTV"} …`}
        actions={
          <Button variant="ghost" onClick={() => controller.cancel()}>
            Abbrechen
          </Button>
        }
      >
        {phase.pairing ? "ColinTV bestätigt den Code gleich. Der Kopplungsdialog am PC muss dafür offen bleiben." : "Einen Moment – die Fernbedienung sucht ColinTV im Netz."}
      </StatusScreen>
    );
  }

  if (phase.kind === "offline" && !state) {
    return (
      <StatusScreen
        tone="problem"
        title={`${phase.tv} ist nicht erreichbar`}
        hints={OFFLINE_HINTS}
        actions={
          <>
            <Button variant="primary" icon="refresh" block onClick={() => controller.reconnect()}>
              Erneut verbinden
            </Button>
            <Button variant="ghost" icon="unlink" block onClick={() => controller.forget()}>
              Neu koppeln
            </Button>
          </>
        }
      >
        {phase.error}
      </StatusScreen>
    );
  }

  const tv = phase.kind === "connecting" ? (phase.tv ?? "ColinTV") : phase.tv;
  const status = phase.kind === "connected" ? "connected" : phase.kind === "connecting" ? "connecting" : "offline";
  return (
    <RemoteControl
      tv={tv}
      status={status}
      error={phase.kind === "offline" ? phase.error : null}
      state={state}
      channels={channels}
      onSend={(message) => void controller.send(message)}
      onReconnect={() => controller.reconnect()}
      onForget={() => controller.forget()}
    />
  );
}
