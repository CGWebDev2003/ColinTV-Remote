import Image from "next/image";
import type { ReactElement } from "react";
import wordmark from "@/assets/wordmark.webp";
import { Spinner } from "../Spinner/Spinner";
import styles from "./Splash.module.css";

/** Startbild, bis die App im Browser läuft. */
export function Splash(): ReactElement {
  return (
    <div className={styles.splash}>
      <Image className={styles.wordmark} src={wordmark} alt="ColinTV" priority />
      <Spinner size="lg" label="Fernbedienung startet" />
    </div>
  );
}
