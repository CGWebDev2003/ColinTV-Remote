import { getCache } from "@vercel/functions";
import { NextResponse } from "next/server";
import { SignalError, type KeyValueStore, type SignalDeps } from "./service";

/**
 * Auf Vercel: Runtime Cache der Region (alle Funktionsinstanzen sehen dieselben Daten).
 * Lokal und beim Selbst-Hosten mit `next start`: Arbeitsspeicher des Prozesses.
 */
function runtimeStore(): KeyValueStore {
  const cache = getCache({ namespace: "colintv-remote" });
  return {
    get: (key) => cache.get(key),
    set: (key, value, ttlSeconds) => cache.set(key, value, { ttl: Math.max(1, ttlSeconds), name: key.split(":")[0] }),
    delete: (key) => cache.delete(key),
  };
}

export function signalDeps(): SignalDeps {
  return { store: runtimeStore(), now: () => Date.now() };
}

/** Adresse des Aufrufers für die Begrenzung der Anfragen (hinter Vercel/Proxy aus den Weiterleitungs-Headern). */
export function clientOf(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "local";
}

const NO_STORE = { "cache-control": "no-store" };

export function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/** Führt eine Aktion aus und übersetzt SignalError in eine JSON-Fehlerantwort. */
export async function handle(action: () => Promise<{ body: unknown; status?: number }>): Promise<NextResponse> {
  try {
    const { body, status } = await action();
    return json(body, status);
  } catch (err) {
    if (err instanceof SignalError) return json({ error: err.message }, err.status);
    console.error("Signalisierung fehlgeschlagen", err);
    return json({ error: "Der Server hat gerade ein Problem. Bitte gleich noch einmal versuchen." }, 500);
  }
}

/** Liest den Anfrage-Text, höchstens `max` Bytes. */
export async function readText(request: Request, max: number): Promise<string> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > max) throw new SignalError(413, "Anfrage zu groß.");
  const text = await request.text();
  if (text.length > max) throw new SignalError(413, "Anfrage zu groß.");
  return text;
}

export async function readJson(request: Request, max = 2048): Promise<unknown> {
  try {
    return JSON.parse(await readText(request, max));
  } catch (err) {
    if (err instanceof SignalError) throw err;
    throw new SignalError(400, "Ungültige Anfrage.");
  }
}
