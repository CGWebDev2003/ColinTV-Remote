"use client";

import { useState, type FormEvent, type ReactElement } from "react";
import { PAIRING_CODE_LENGTH } from "@/lib/protocol";
import { Button } from "../Button/Button";
import styles from "./CodeForm.module.css";

export interface CodeFormProps {
  onSubmit: (code: string) => void;
}

/** Eingabe des sechsstelligen Codes vom Fernseher; schickt ab, sobald er vollständig ist. */
export function CodeForm({ onSubmit }: CodeFormProps): ReactElement {
  const [code, setCode] = useState("");
  const complete = code.length === PAIRING_CODE_LENGTH;

  const submit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (complete) onSubmit(code);
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.label} htmlFor="pair-code">
        Code vom Fernseher
      </label>
      <input
        id="pair-code"
        className={styles.input}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        enterKeyHint="go"
        pattern="[0-9]*"
        maxLength={PAIRING_CODE_LENGTH}
        placeholder="000000"
        aria-describedby="pair-code-help"
        value={code}
        onChange={(e) => {
          const digits = e.currentTarget.value.replace(/\D/g, "").slice(0, PAIRING_CODE_LENGTH);
          setCode(digits);
          if (digits.length === PAIRING_CODE_LENGTH && digits !== code) onSubmit(digits);
        }}
      />
      <p id="pair-code-help" className={styles.help}>
        Sechs Ziffern, gültig 10 Minuten
      </p>
      <Button type="submit" variant="primary" icon="remote" block disabled={!complete}>
        Koppeln
      </Button>
    </form>
  );
}
