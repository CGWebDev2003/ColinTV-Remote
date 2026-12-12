"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import type { RemoteChannel, RemoteKey } from "@/lib/protocol";
import { KeyButton } from "../KeyButton/KeyButton";
import styles from "./Keypad.module.css";

export interface KeypadProps {
  /** Sender der aktiven Liste, um zur Nummer den Namen zu zeigen */
  channels: RemoteChannel[];
  disabled: boolean;
  onKey: (key: RemoteKey) => void;
}

/** So lange wartet ColinTV nach der letzten Ziffer, bevor es umschaltet. */
const DIGIT_DELAY_MS = 1500;
const MAX_DIGITS = 4;
const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/** Zifferntasten: Sendernummer eintippen wie auf einer echten Fernbedienung. */
export function Keypad({ channels, disabled, onKey }: KeypadProps): ReactElement {
  const [typed, setTyped] = useState("");
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const clearSoon = (): void => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setTyped(""), DIGIT_DELAY_MS);
  };

  const digit = (d: (typeof DIGITS)[number] | "0"): void => {
    onKey(d);
    setTyped((t) => (t.length >= MAX_DIGITS ? d : t + d));
    clearSoon();
  };

  const finish = (key: "ok" | "back"): void => {
    onKey(key);
    if (timer.current !== null) window.clearTimeout(timer.current);
    setTyped("");
  };

  const target = typed ? channels.find((c) => c.number === Number(typed)) : undefined;

  return (
    <div className={styles.keypad}>
      <output className={styles.display} aria-live="polite">
        {typed ? (
          <>
            <span className={styles.typed}>{typed}</span>
            <span className={styles.target}>{target ? target.name : "Kein Sender mit dieser Nummer"}</span>
          </>
        ) : (
          <span className={styles.hint}>Sendernummer eintippen</span>
        )}
      </output>
      <div className={styles.grid}>
        {DIGITS.map((d) => (
          <KeyButton key={d} label={d} text={d} size="lg" disabled={disabled} onPress={() => digit(d)} />
        ))}
        <KeyButton label="Zurück" icon="back" size="lg" variant="flat" disabled={disabled} onPress={() => finish("back")} />
        <KeyButton label="0" text="0" size="lg" disabled={disabled} onPress={() => digit("0")} />
        <KeyButton label="OK" text="OK" size="lg" variant="ok" disabled={disabled} onPress={() => finish("ok")} />
      </div>
    </div>
  );
}
