// Browser-Funktionen, die (noch) nicht in den DOM-Typen von TypeScript stehen.

export interface DetectedBarcode {
  rawValue: string;
}

export interface BarcodeDetectorInstance {
  detect(source: ImageBitmapSource): Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance;
  getSupportedFormats(): Promise<string[]>;
}

/** Chrome/Edge/Samsung: „App installieren“ selbst anbieten. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    /** Shape Detection API (Chrome auf Android, nicht in Safari) */
    BarcodeDetector?: BarcodeDetectorConstructor;
  }
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
  interface Navigator {
    /** iOS: als Web-App vom Home-Bildschirm gestartet */
    standalone?: boolean;
  }
}

/** Kann dieser Browser QR-Codes selbst erkennen (für den Scanner in der App)? */
export function canScanQr(): boolean {
  return typeof window !== "undefined" && typeof window.BarcodeDetector === "function" && typeof navigator.mediaDevices?.getUserMedia === "function";
}

export async function createQrDetector(): Promise<BarcodeDetectorInstance | null> {
  const Detector = window.BarcodeDetector;
  if (!Detector) return null;
  try {
    const formats = await Detector.getSupportedFormats();
    return formats.includes("qr_code") ? new Detector({ formats: ["qr_code"] }) : null;
  } catch {
    return null;
  }
}

/** Läuft die App installiert (Home-Bildschirm) statt im Browser-Tab? */
export function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}

export function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

/** Kurzes Vibrieren als Rückmeldung beim Tastendruck (Android); woanders einfach nichts. */
export function tapFeedback(): void {
  if (!("vibrate" in navigator)) return;
  try {
    navigator.vibrate(8);
  } catch {
    // z. B. ohne vorherige Nutzergeste blockiert
  }
}
