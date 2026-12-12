"use client";

import { useEffect, useRef, type MouseEvent, type PointerEvent, type ReactElement, type ReactNode } from "react";
import { tapFeedback } from "@/lib/browser";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./KeyButton.module.css";

/** Gedrückt halten wiederholt die Taste: erst nach dieser Pause, dann in diesem Takt. */
const REPEAT_DELAY_MS = 420;
const REPEAT_EVERY_MS = 140;

export interface KeyButtonProps {
  /** Name der Taste für Screenreader und Tooltip; bei `caption` die Beschriftung */
  label: string;
  icon?: IconName;
  /** Text statt Icon (z. B. „OK“ oder eine Ziffer) */
  text?: ReactNode;
  /** Beschriftung unter dem Icon (Kachel) */
  caption?: string;
  onPress: () => void;
  /** Gedrückt halten wiederholt die Taste (Pfeile, Lautstärke, Programm) */
  repeat?: boolean;
  /**
   * round: runde Taste · tile: Kachel mit Beschriftung · flat: Taste ohne eigene Fläche (im Steuerkreuz/in Wippen) ·
   * ok: hervorgehobene Bestätigungstaste
   */
  variant?: "round" | "tile" | "flat" | "ok";
  size?: "md" | "lg";
  /** Schalter mit Zustand (z. B. Stumm, Vollbild) */
  pressed?: boolean;
  disabled?: boolean;
}

/** Taste der Fernbedienung: reagiert sofort beim Antippen, auf Wunsch mit Wiederholung beim Halten. */
export function KeyButton({ label, icon, text, caption, onPress, repeat = false, variant = "round", size = "md", pressed, disabled = false }: KeyButtonProps): ReactElement {
  const timer = useRef<number | null>(null);

  const stopRepeat = (): void => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const press = (): void => {
    tapFeedback();
    onPress();
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>): void => {
    if (!repeat || disabled || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press();
    stopRepeat();
    const loop = (delay: number): void => {
      timer.current = window.setTimeout(() => {
        press();
        loop(REPEAT_EVERY_MS);
      }, delay);
    };
    loop(REPEAT_DELAY_MS);
  };

  const onClick = (e: MouseEvent<HTMLButtonElement>): void => {
    // Tasten mit Wiederholung lösen schon beim Herunterdrücken aus; hier nur noch Tastatur (detail 0).
    if (repeat && e.detail !== 0) return;
    press();
  };

  return (
    <button
      type="button"
      className={[styles.key, styles[variant], styles[size], repeat ? styles.repeat : ""].join(" ")}
      aria-label={caption ? undefined : label}
      title={caption ? undefined : label}
      aria-pressed={pressed}
      disabled={disabled}
      onPointerDown={onPointerDown}
      onPointerUp={stopRepeat}
      onPointerCancel={stopRepeat}
      onLostPointerCapture={stopRepeat}
      onClick={onClick}
      onContextMenu={(e) => e.preventDefault()}
    >
      {icon ? <Icon name={icon} size={size === "lg" || variant === "ok" ? "lg" : "md"} /> : null}
      {text !== undefined ? <span className={styles.text}>{text}</span> : null}
      {caption ? <span className={styles.caption}>{caption}</span> : null}
    </button>
  );
}
