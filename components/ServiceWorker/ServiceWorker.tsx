"use client";

import { useEffect } from "react";
import { captureInstallPrompt } from "@/lib/install";

/**
 * Meldet den Service Worker an (nur im Produktions-Build: im Dev-Server stört der Cache das Neuladen)
 * und hebt das Installationsangebot des Browsers für später auf.
 */
export function ServiceWorker(): null {
  useEffect(() => {
    const release = captureInstallPrompt();
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => undefined);
    }
    return release;
  }, []);
  return null;
}
