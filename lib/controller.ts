import { ConnectError, RemoteConnection, resolveCode, type Welcome } from "@/lib/connection";
import { forgetPairing, loadPairing, savePairing, type StoredPairing } from "@/lib/pairing";
import { isPairingCode, parsePairingHash, type PairAuth, type RemoteChannel, type RemoteToTv, type TvState } from "@/lib/protocol";

export type Phase =
  /** Kein Fernseher gekoppelt: Code eingeben oder QR-Code scannen */
  | { kind: "unpaired"; notice: string | null }
  /** Verbindungsaufbau; `pairing` = erstmaliges Koppeln */
  | { kind: "connecting"; tv: string | null; pairing: boolean }
  | { kind: "connected"; tv: string }
  /** Gekoppelt, aber gerade keine Verbindung */
  | { kind: "offline"; tv: string; error: string };

export interface RemoteSnapshot {
  phase: Phase;
  state: TvState | null;
  channels: { listId: string; items: RemoteChannel[] } | null;
}

/**
 * Zustand der Fernbedienung als externer Store (für useSyncExternalStore):
 * Kopplung, Verbindung, automatisches Wiederverbinden, Zustand und Senderliste von ColinTV.
 */
export class RemoteController {
  private snapshot: RemoteSnapshot;
  private readonly listeners = new Set<() => void>();
  private connection: RemoteConnection | null = null;
  /** Steigt mit jedem Verbindungsversuch; ältere Versuche verwerfen ihr Ergebnis. */
  private attempt = 0;
  private pending: { room: string; code: string } | null;

  constructor(
    private readonly device: string,
    /** Kopplung aus dem QR-Code, mit dem die App geöffnet wurde */
    pending: { room: string; code: string } | null,
  ) {
    this.pending = pending;
    const stored = loadPairing();
    this.snapshot = {
      phase: pending
        ? { kind: "connecting", tv: null, pairing: true }
        : stored
          ? { kind: "connecting", tv: stored.tv, pairing: false }
          : { kind: "unpaired", notice: null },
      state: null,
      channels: null,
    };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): RemoteSnapshot => this.snapshot;

  /** Beim Öffnen: QR-Kopplung fortsetzen oder mit dem gespeicherten Fernseher verbinden. */
  start(): void {
    if (this.pending) {
      void this.connect(this.pending.room, { kind: "code", code: this.pending.code }, null);
      return;
    }
    const stored = loadPairing();
    if (stored) void this.connect(stored.room, { kind: "token", token: stored.token }, stored);
  }

  /** Eingetippter Zahlencode. */
  async pairWithCode(code: string): Promise<void> {
    if (!isPairingCode(code)) {
      this.set({ phase: { kind: "unpaired", notice: "Bitte die sechs Ziffern vom Fernseher eingeben." } });
      return;
    }
    const attempt = ++this.attempt;
    this.set({ phase: { kind: "connecting", tv: null, pairing: true } });
    try {
      const room = await resolveCode(code);
      if (attempt !== this.attempt) return;
      await this.connect(room, { kind: "code", code }, null, attempt);
    } catch (err) {
      if (attempt !== this.attempt) return;
      this.set({ phase: { kind: "unpaired", notice: err instanceof Error ? err.message : "Das hat nicht geklappt." } });
    }
  }

  /** Inhalt eines gescannten QR-Codes. */
  pairWithScan(text: string): void {
    let hash = "";
    try {
      hash = new URL(text).hash;
    } catch {
      // kein URL
    }
    const pair = parsePairingHash(hash);
    if (!pair) {
      this.set({ phase: { kind: "unpaired", notice: "Das ist kein QR-Code von ColinTV." } });
      return;
    }
    void this.connect(pair.room, { kind: "code", code: pair.code }, null);
  }

  /** Erneut verbinden (Taste oder App wieder im Vordergrund). */
  reconnect(): void {
    const stored = loadPairing();
    if (!stored) return;
    void this.connect(stored.room, { kind: "token", token: stored.token }, stored);
  }

  /** App kommt in den Vordergrund oder das Netz ist zurück: verbinden, falls nötig. */
  wake(): void {
    const { phase } = this.snapshot;
    if (phase.kind === "offline" || (phase.kind === "connected" && !this.connection?.isOpen)) this.reconnect();
  }

  send(message: RemoteToTv): boolean {
    return this.connection?.send(message) ?? false;
  }

  /** Abmelden: ColinTV vergisst das Handy, das Handy vergisst ColinTV. */
  forget(): void {
    const connection = this.connection;
    this.connection = null;
    // Kurz warten, damit die Abmeldung noch über den Datenkanal geht.
    if (connection?.send({ t: "forget" })) setTimeout(() => connection.close(), 500);
    else connection?.close();
    this.drop({ kind: "unpaired", notice: null });
  }

  /** Abbrechen eines laufenden Koppelns. */
  cancel(): void {
    this.attempt++;
    this.pending = null;
    this.connection?.close();
    this.connection = null;
    const stored = loadPairing();
    this.set({ phase: stored ? { kind: "offline", tv: stored.tv, error: "Abgebrochen." } : { kind: "unpaired", notice: null } });
  }

  dispose(): void {
    this.attempt++;
    this.connection?.close();
    this.connection = null;
  }

  private async connect(room: string, auth: PairAuth, stored: StoredPairing | null, attempt = ++this.attempt): Promise<void> {
    this.connection?.close();
    const pairing = auth.kind === "code";
    this.set({ phase: { kind: "connecting", tv: stored?.tv ?? null, pairing } });
    const connection = new RemoteConnection({
      onState: (state) => {
        if (this.connection === connection) this.set({ state });
      },
      onChannels: (listId, items) => {
        if (this.connection === connection) this.set({ channels: { listId, items } });
      },
      onRevoked: () => {
        if (this.connection === connection) this.drop({ kind: "unpaired", notice: "ColinTV hat dieses Handy entfernt. Zum Weiterbenutzen bitte neu koppeln." });
      },
      onLost: () => {
        if (this.connection !== connection) return;
        this.connection = null;
        const current = loadPairing();
        if (!current) return;
        this.set({ phase: { kind: "offline", tv: current.tv, error: "Verbindung zu ColinTV unterbrochen." } });
        // Sofort einmal neu versuchen; schlägt das fehl, bleibt „Erneut verbinden“.
        if (typeof document === "undefined" || document.visibilityState === "visible") this.reconnect();
      },
    });
    this.connection = connection;
    let welcome: Welcome;
    try {
      welcome = await connection.open(room, auth, this.device);
    } catch (err) {
      if (attempt !== this.attempt) return;
      this.connection = null;
      const message = err instanceof Error ? err.message : "Die Verbindung ist fehlgeschlagen.";
      if (pairing) {
        this.pending = null;
        this.set({ phase: { kind: "unpaired", notice: message } });
      } else if (err instanceof ConnectError && err.kind === "denied") {
        this.drop({ kind: "unpaired", notice: message });
      } else {
        this.set({ phase: { kind: "offline", tv: stored?.tv ?? "ColinTV", error: message } });
      }
      return;
    }
    if (attempt !== this.attempt) {
      connection.close();
      return;
    }
    this.pending = null;
    const token = welcome.token ?? stored?.token;
    if (!token) {
      connection.close();
      this.set({ phase: { kind: "unpaired", notice: "ColinTV hat keinen Schlüssel geschickt. Bitte erneut koppeln." } });
      return;
    }
    savePairing({ room, token, tv: welcome.tv, deviceId: welcome.deviceId });
    this.set({ phase: { kind: "connected", tv: welcome.tv } });
  }

  /** Kopplung vergessen und Verbindung trennen. */
  private drop(phase: Phase): void {
    this.attempt++;
    forgetPairing();
    this.connection?.close();
    this.connection = null;
    this.set({ phase, state: null, channels: null });
  }

  private set(patch: Partial<RemoteSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener();
  }
}
