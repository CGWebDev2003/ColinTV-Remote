"use client";

import Image from "next/image";
import { useState, type ReactElement } from "react";
import styles from "./ChannelLogo.module.css";

export interface ChannelLogoProps {
  name: string;
  /** Logo-Adresse aus der Playlist von ColinTV (beliebiger Server) oder leer */
  logo: string;
  size?: "sm" | "md";
}

const PIXELS = { sm: 40, md: 56 } as const;

function initials(name: string): string {
  const words = name.replace(/[([].*?[)\]]/g, "").trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}` : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

/** https-Adresse für das Logo: http-Logos würden auf der https-Seite ohnehin hochgestuft. */
function secure(url: string): string {
  if (url.startsWith("https://")) return url;
  if (url.startsWith("http://")) return `https://${url.slice("http://".length)}`;
  return "";
}

/** Sender-Logo mit Monogramm, falls es fehlt oder nicht lädt. */
export function ChannelLogo({ name, logo, size = "md" }: ChannelLogoProps): ReactElement {
  const src = secure(logo);
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const showImage = src !== "" && failedFor !== src;
  return (
    <span className={`${styles.logo} ${styles[size]}`}>
      {showImage ? (
        // Logos liegen auf beliebigen fremden Servern: ohne Optimierung direkt laden.
        <Image className={styles.image} src={src} alt="" width={PIXELS[size]} height={PIXELS[size]} unoptimized loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedFor(src)} />
      ) : (
        <span className={styles.monogram} aria-hidden="true">
          {initials(name)}
        </span>
      )}
    </span>
  );
}
