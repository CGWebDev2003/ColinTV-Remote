"use client";

import type { ReactElement } from "react";
import type { RemoteKey, TvState } from "@/lib/protocol";
import { KeyButton } from "../KeyButton/KeyButton";
import styles from "./ControlPad.module.css";

export interface ControlPadProps {
  state: TvState | null;
  disabled: boolean;
  onKey: (key: RemoteKey) => void;
}

/** Haupttasten: Steuerkreuz mit OK, Lautstärke- und Programmwippe, Funktionstasten. */
export function ControlPad({ state, disabled, onKey }: ControlPadProps): ReactElement {
  const fullscreen = state?.fullscreen ?? false;
  return (
    <div className={styles.pad}>
      <div className={styles.functions}>
        <KeyButton variant="tile" label="Zurück" caption="Zurück" icon="back" disabled={disabled} onPress={() => onKey("back")} />
        <KeyButton variant="tile" label="Letzter Sender" caption="Letzter" icon="previous" disabled={disabled} onPress={() => onKey("previous")} />
        <KeyButton variant="tile" label="Programmführer" caption="Programm" icon="guide" pressed={state?.view === "guide"} disabled={disabled} onPress={() => onKey("guide")} />
        <KeyButton variant="tile" label="Senderliste" caption="Liste" icon="list" disabled={disabled} onPress={() => onKey("list")} />
      </div>

      <div className={styles.main}>
        <div className={styles.rocker} role="group" aria-label="Lautstärke-Tasten">
          <KeyButton variant="flat" label="Lauter" icon="plus" repeat disabled={disabled} onPress={() => onKey("volumeUp")} />
          <span className={styles.rockerLabel} aria-hidden="true">
            Vol
          </span>
          <KeyButton variant="flat" label="Leiser" icon="minus" repeat disabled={disabled} onPress={() => onKey("volumeDown")} />
        </div>

        <div className={styles.dpad} role="group" aria-label="Steuerkreuz">
          <span className={styles.up}>
            <KeyButton variant="flat" label="Hoch" icon="up" repeat disabled={disabled} onPress={() => onKey("up")} />
          </span>
          <span className={styles.left}>
            <KeyButton variant="flat" label="Links" icon="left" repeat disabled={disabled} onPress={() => onKey("left")} />
          </span>
          <span className={styles.center}>
            <KeyButton variant="ok" label="OK" text="OK" disabled={disabled} onPress={() => onKey("ok")} />
          </span>
          <span className={styles.right}>
            <KeyButton variant="flat" label="Rechts" icon="right" repeat disabled={disabled} onPress={() => onKey("right")} />
          </span>
          <span className={styles.down}>
            <KeyButton variant="flat" label="Runter" icon="down" repeat disabled={disabled} onPress={() => onKey("down")} />
          </span>
        </div>

        <div className={styles.rocker} role="group" aria-label="Programm-Tasten">
          <KeyButton variant="flat" label="Nächster Sender" icon="up" repeat disabled={disabled} onPress={() => onKey("channelUp")} />
          <span className={styles.rockerLabel} aria-hidden="true">
            P
          </span>
          <KeyButton variant="flat" label="Vorheriger Sender" icon="down" repeat disabled={disabled} onPress={() => onKey("channelDown")} />
        </div>
      </div>

      <div className={styles.toggles}>
        <KeyButton variant="tile" label="Stumm" caption="Stumm" icon="mute" pressed={state?.muted ?? false} disabled={disabled} onPress={() => onKey("mute")} />
        <KeyButton
          variant="tile"
          label="Vollbild"
          caption="Vollbild"
          icon={fullscreen ? "fullscreenExit" : "fullscreen"}
          pressed={fullscreen}
          disabled={disabled}
          onPress={() => onKey("fullscreen")}
        />
        <KeyButton variant="tile" label="Mini-Player" caption="Mini-Player" icon="miniPlayer" pressed={state?.mini ?? false} disabled={disabled} onPress={() => onKey("mini")} />
      </div>
    </div>
  );
}
