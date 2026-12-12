import { beforeEach, describe, expect, it } from "vitest";
import { LIMITS, MAILBOX_MAX_MESSAGES, MAILBOX_TTL_SECONDS, SignalError, createPairing, deletePairing, postMessage, readMessages, resolvePairing, type KeyValueStore, type SignalDeps } from "@/lib/signal/service";

const ROOM = "R".repeat(22);
const BOX = "B".repeat(22);
const CLIENT = "203.0.113.7";

/** Speicher mit Ablaufzeit nach der Testuhr. */
function memoryStore(clock: { now: number }): KeyValueStore {
  const data = new Map<string, { value: string; until: number }>();
  return {
    async get(key) {
      const entry = data.get(key);
      if (!entry || entry.until <= clock.now) return null;
      return JSON.parse(entry.value) as unknown;
    },
    async set(key, value, ttl) {
      data.set(key, { value: JSON.stringify(value), until: clock.now + ttl * 1000 });
    },
    async delete(key) {
      data.delete(key);
    },
  };
}

let clock: { now: number };
let deps: SignalDeps;
let codes: string[];

beforeEach(() => {
  clock = { now: Date.UTC(2026, 11, 12, 12) };
  codes = ["123456", "123456", "654321"];
  deps = { store: memoryStore(clock), now: () => clock.now, code: () => codes.shift() ?? "999999" };
});

async function rejects(p: Promise<unknown>, status: number): Promise<void> {
  const err = await p.then(() => null, (e: unknown) => e);
  expect(err).toBeInstanceOf(SignalError);
  expect(err instanceof SignalError ? err.status : 0).toBe(status);
}

describe("Kopplungscodes", () => {
  it("vergibt eindeutige Codes, löst sie auf und lässt sie nach zehn Minuten verfallen", async () => {
    expect(await createPairing(deps, ROOM, CLIENT)).toEqual({ code: "123456", ttl: 600 });
    // Der nächste Zufallscode ist schon vergeben: es wird ein anderer gezogen.
    expect(await createPairing(deps, "S".repeat(22), CLIENT)).toEqual({ code: "654321", ttl: 600 });
    expect(await resolvePairing(deps, "123456", "198.51.100.1")).toEqual({ room: ROOM });
    clock.now += 601_000;
    await rejects(resolvePairing(deps, "123456", "198.51.100.1"), 404);
  });

  it("lehnt ungültige Räume und Codes ab", async () => {
    await rejects(createPairing(deps, "kurz", CLIENT), 400);
    await rejects(createPairing(deps, null, CLIENT), 400);
    await rejects(resolvePairing(deps, "12a456", CLIENT), 404);
    await rejects(resolvePairing(deps, "000000", CLIENT), 404);
  });

  it("nur der eigene Raum darf einen Code beenden", async () => {
    await createPairing(deps, ROOM, CLIENT);
    await deletePairing(deps, "123456", "X".repeat(22));
    expect(await resolvePairing(deps, "123456", CLIENT)).toEqual({ room: ROOM });
    await deletePairing(deps, "123456", ROOM);
    await rejects(resolvePairing(deps, "123456", CLIENT), 404);
  });

  it("bremst Rateversuche pro Adresse", async () => {
    await createPairing(deps, ROOM, CLIENT);
    for (let i = 0; i < LIMITS.resolvePairing.max; i++) await resolvePairing(deps, "123456", "192.0.2.9").catch(() => undefined);
    await rejects(resolvePairing(deps, "123456", "192.0.2.9"), 429);
    // Andere Adressen sind nicht betroffen, und nach Ablauf des Zeitfensters geht es weiter.
    expect(await resolvePairing(deps, "123456", "192.0.2.10")).toEqual({ room: ROOM });
    clock.now += LIMITS.resolvePairing.windowSeconds * 1000;
    const { code } = await createPairing(deps, ROOM, CLIENT);
    expect(await resolvePairing(deps, code, "192.0.2.9")).toEqual({ room: ROOM });
  });
});

describe("Briefkästen", () => {
  const offer = (id: string): string => JSON.stringify({ type: "offer", id, from: BOX, sdp: "v=0" });

  it("liefert Nachrichten mit Alter, ohne sie zu löschen, und vergisst sie nach einer Minute", async () => {
    await postMessage(deps, ROOM, offer("o1"), CLIENT);
    clock.now += 1500;
    await postMessage(deps, ROOM, offer("o2"), CLIENT);
    const first = await readMessages(deps, ROOM);
    expect(first.messages.map((m) => [m.age, (m.message as { id: string }).id])).toEqual([
      [1500, "o1"],
      [0, "o2"],
    ]);
    expect(await readMessages(deps, ROOM)).toEqual(first);
    clock.now += MAILBOX_TTL_SECONDS * 1000;
    expect(await readMessages(deps, ROOM)).toEqual({ messages: [] });
  });

  it("hält höchstens die letzten Nachrichten", async () => {
    for (let i = 0; i < MAILBOX_MAX_MESSAGES + 5; i++) await postMessage(deps, BOX, offer(`o${i}`), `c${i}`);
    const { messages } = await readMessages(deps, BOX);
    expect(messages).toHaveLength(MAILBOX_MAX_MESSAGES);
    expect((messages[0]?.message as { id: string }).id).toBe("o5");
  });

  it("lehnt kaputte, zu große und fremde Nachrichten ab", async () => {
    await rejects(postMessage(deps, "../x", offer("o1"), CLIENT), 400);
    await rejects(postMessage(deps, BOX, "kein json", CLIENT), 400);
    await rejects(postMessage(deps, BOX, JSON.stringify({ id: "o1" }), CLIENT), 400);
    await rejects(postMessage(deps, BOX, JSON.stringify([1, 2]), CLIENT), 400);
    await rejects(postMessage(deps, BOX, JSON.stringify({ type: "offer", id: "o1", sdp: "x".repeat(20_000) }), CLIENT), 413);
    await rejects(readMessages(deps, "zu-kurz"), 400);
  });
});
