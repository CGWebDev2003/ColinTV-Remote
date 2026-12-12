import { isBoxId } from "@/lib/protocol";

/** Gekoppelter Fernseher, wie ihn das Handy speichert. */
export interface StoredPairing {
  room: string;
  token: string;
  tv: string;
  deviceId: string;
}

const KEY = "colintv-remote:pairing";

function isStoredPairing(v: unknown): v is StoredPairing {
  return (
    typeof v === "object" &&
    v !== null &&
    "room" in v &&
    isBoxId(v.room) &&
    "token" in v &&
    typeof v.token === "string" &&
    "tv" in v &&
    typeof v.tv === "string" &&
    "deviceId" in v &&
    typeof v.deviceId === "string"
  );
}

export function loadPairing(): StoredPairing | null {
  try {
    const raw = localStorage.getItem(KEY);
    const value: unknown = raw ? JSON.parse(raw) : null;
    return isStoredPairing(value) ? value : null;
  } catch {
    return null;
  }
}

export function savePairing(pairing: StoredPairing): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(pairing));
  } catch {
    // Privater Modus ohne Speicher: dann eben nur für diese Sitzung.
  }
}

export function forgetPairing(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nichts zu tun
  }
}

/** Gerätename für ColinTV (Einstellungen › Fernbedienung), aus dem User-Agent geraten. */
export function deviceName(userAgent: string): string {
  if (/iPhone/.test(userAgent)) return "iPhone";
  if (/iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && /Mobile/.test(userAgent))) return "iPad";
  const android = /Android[^;]*;\s*([^;)]+?)(?:\s+Build\/[^;)]*)?[;)]/.exec(userAgent);
  if (android?.[1] && android[1] !== "K") return android[1].trim();
  if (/Android/.test(userAgent)) return "Android-Handy";
  if (/Windows/.test(userAgent)) return "Windows-PC";
  if (/Macintosh/.test(userAgent)) return "Mac";
  if (/Linux/.test(userAgent)) return "Linux-Gerät";
  return "Handy";
}
