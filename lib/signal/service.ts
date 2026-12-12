import { randomInt } from "node:crypto";
import { PAIRING_CODE_LENGTH, PAIRING_TTL_SECONDS, isBoxId, isPairingCode } from "@/lib/protocol";
import { isObj } from "./guards";

/**
 * Vermittlung zwischen ColinTV und Handy. Der Server kennt nur kurzlebige Daten:
 * Kopplungscodes (Code → Raum des Fernsehers) und Briefkästen mit Verbindungsangeboten und Antworten.
 * Die eigentliche Verbindung läuft danach direkt (WebRTC); Befehle sieht der Server nie.
 */

/** Schlüssel-Wert-Speicher mit Ablaufzeit (Vercel Runtime Cache oder Arbeitsspeicher). */
export interface KeyValueStore {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface SignalDeps {
  store: KeyValueStore;
  now: () => number;
  /** Zufälliger Kopplungscode; austauschbar für Tests. */
  code?: () => string;
}

export class SignalError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Nachrichten bleiben so lange im Briefkasten (Lesen löscht nicht; Empfänger erkennen Doppeltes an der ID). */
export const MAILBOX_TTL_SECONDS = 60;
export const MAILBOX_MAX_MESSAGES = 20;
export const MESSAGE_MAX_BYTES = 16_384;

/** Höchstens so viele Anfragen pro Adresse und Zeitfenster. */
export const LIMITS = {
  createPairing: { max: 20, windowSeconds: 600 },
  resolvePairing: { max: 12, windowSeconds: 600 },
  postMessage: { max: 120, windowSeconds: 60 },
} as const;

type LimitName = keyof typeof LIMITS;

interface MailboxEntry {
  at: number;
  message: unknown;
}

const isEntry = (v: unknown): v is MailboxEntry => isObj(v) && typeof v.at === "number" && "message" in v;

const randomCode = (): string => String(randomInt(0, 10 ** PAIRING_CODE_LENGTH)).padStart(PAIRING_CODE_LENGTH, "0");

async function limit(deps: SignalDeps, name: LimitName, client: string): Promise<void> {
  const { max, windowSeconds } = LIMITS[name];
  const key = `rate:${name}:${client}`;
  const now = deps.now();
  const stored = await deps.store.get(key);
  const current =
    isObj(stored) && typeof stored.count === "number" && typeof stored.reset === "number" && stored.reset > now ? { count: stored.count, reset: stored.reset } : null;
  const count = (current?.count ?? 0) + 1;
  const reset = current?.reset ?? now + windowSeconds * 1000;
  if (count > max) throw new SignalError(429, "Zu viele Versuche. Bitte kurz warten und dann erneut probieren.");
  await deps.store.set(key, { count, reset }, Math.ceil((reset - now) / 1000));
}

/** ColinTV holt einen Zahlencode für seinen Raum. */
export async function createPairing(deps: SignalDeps, room: unknown, client: string): Promise<{ code: string; ttl: number }> {
  if (!isBoxId(room)) throw new SignalError(400, "Ungültiger Raum.");
  await limit(deps, "createPairing", client);
  const next = deps.code ?? randomCode;
  for (let i = 0; i < 8; i++) {
    const code = next();
    if (!isPairingCode(code)) continue;
    if ((await deps.store.get(`pair:${code}`)) !== null) continue;
    await deps.store.set(`pair:${code}`, { room }, PAIRING_TTL_SECONDS);
    return { code, ttl: PAIRING_TTL_SECONDS };
  }
  throw new SignalError(503, "Gerade ist kein Code frei. Bitte gleich noch einmal versuchen.");
}

/** Das Handy löst einen eingetippten Code in den Raum des Fernsehers auf. */
export async function resolvePairing(deps: SignalDeps, code: unknown, client: string): Promise<{ room: string }> {
  await limit(deps, "resolvePairing", client);
  if (!isPairingCode(code)) throw new SignalError(404, "Diesen Code gibt es nicht. Bitte den Code vom Fernseher prüfen.");
  const stored = await deps.store.get(`pair:${code}`);
  if (!isObj(stored) || !isBoxId(stored.room)) throw new SignalError(404, "Diesen Code gibt es nicht (mehr). Bitte am Fernseher einen neuen Code holen.");
  return { room: stored.room };
}

/** ColinTV beendet eine Kopplung: Der Code gilt sofort nicht mehr. Nur der Raum, dem er gehört, darf das. */
export async function deletePairing(deps: SignalDeps, code: unknown, room: unknown): Promise<void> {
  if (!isPairingCode(code) || !isBoxId(room)) throw new SignalError(400, "Ungültige Anfrage.");
  const stored = await deps.store.get(`pair:${code}`);
  if (isObj(stored) && stored.room === room) await deps.store.delete(`pair:${code}`);
}

/** Legt eine Nachricht (Angebot, Antwort, Absage) in einen Briefkasten. */
export async function postMessage(deps: SignalDeps, box: unknown, raw: string, client: string): Promise<void> {
  if (!isBoxId(box)) throw new SignalError(400, "Ungültiger Briefkasten.");
  if (new TextEncoder().encode(raw).length > MESSAGE_MAX_BYTES) throw new SignalError(413, "Nachricht zu groß.");
  let message: unknown;
  try {
    message = JSON.parse(raw);
  } catch {
    throw new SignalError(400, "Ungültige Nachricht.");
  }
  if (!isObj(message) || typeof message.type !== "string" || message.type.length > 20 || typeof message.id !== "string" || message.id.length > 64) {
    throw new SignalError(400, "Ungültige Nachricht.");
  }
  await limit(deps, "postMessage", client);
  const now = deps.now();
  const key = `box:${box}`;
  const stored = await deps.store.get(key);
  const fresh = (Array.isArray(stored) ? stored.filter(isEntry) : []).filter((e) => now - e.at < MAILBOX_TTL_SECONDS * 1000);
  const entries = [...fresh, { at: now, message }].slice(-MAILBOX_MAX_MESSAGES);
  await deps.store.set(key, entries, MAILBOX_TTL_SECONDS);
}

/** Liest einen Briefkasten. `age` ist das Alter jeder Nachricht in ms (unabhängig von der Uhr des Lesenden). */
export async function readMessages(deps: SignalDeps, box: unknown): Promise<{ messages: { age: number; message: unknown }[] }> {
  if (!isBoxId(box)) throw new SignalError(400, "Ungültiger Briefkasten.");
  const now = deps.now();
  const stored = await deps.store.get(`box:${box}`);
  const entries = Array.isArray(stored) ? stored.filter(isEntry) : [];
  return {
    messages: entries.filter((e) => now - e.at < MAILBOX_TTL_SECONDS * 1000).map((e) => ({ age: Math.max(0, now - e.at), message: e.message })),
  };
}
