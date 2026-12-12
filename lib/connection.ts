import {
  DATA_CHANNEL_LABEL,
  ICE_SERVERS,
  PROTOCOL_VERSION,
  isSignalMessage,
  isTvToRemote,
  type DeniedReason,
  type PairAuth,
  type RemoteChannel,
  type RemoteToTv,
  type TvState,
} from "@/lib/protocol";

/** Wie lange das Handy auf die Antwort von ColinTV wartet (ColinTV fragt je nach Lage alle 1–10 s nach). */
const ANSWER_TIMEOUT_MS = 25_000;
const ANSWER_POLL_MS = 600;
const OPEN_TIMEOUT_MS = 15_000;
const WELCOME_TIMEOUT_MS = 10_000;
const GATHER_TIMEOUT_MS = 2000;
const PING_MS = 15_000;
const PONG_TIMEOUT_MS = 40_000;

export interface Welcome {
  tv: string;
  deviceId: string;
  /** Nur beim Koppeln: der Token für spätere Verbindungen */
  token: string | null;
}

export interface ConnectionEvents {
  onState: (state: TvState) => void;
  onChannels: (listId: string, channels: RemoteChannel[]) => void;
  onRevoked: () => void;
  /** Verbindung verloren (nicht bei close()) */
  onLost: () => void;
}

export type ConnectErrorKind = "unanswered" | "busy" | "network" | "denied" | "server";

/** Fehler beim Verbinden, mit einer Meldung für Menschen. */
export class ConnectError extends Error {
  constructor(
    readonly kind: ConnectErrorKind,
    message: string,
    readonly reason?: DeniedReason,
  ) {
    super(message);
  }
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** Zufällige, URL-sichere ID (funktioniert auch ohne sicheren Kontext). */
export function randomId(length = 22): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => ALPHABET[b % 64]).join("");
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function serverMessage(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") return body.error;
  } catch {
    // kein JSON
  }
  return `Der Server antwortet mit Fehler ${res.status}.`;
}

/** Zahlencode → Raum des Fernsehers. */
export async function resolveCode(code: string): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`/api/pairings/${code}`, { cache: "no-store" });
  } catch {
    throw new ConnectError("network", "Keine Internetverbindung. Bitte WLAN prüfen.");
  }
  if (!res.ok) throw new ConnectError("server", await serverMessage(res));
  const body: unknown = await res.json();
  if (typeof body !== "object" || body === null || !("room" in body) || typeof body.room !== "string") {
    throw new ConnectError("server", "Unerwartete Antwort vom Server.");
  }
  return body.room;
}

function gathered(pc: RTCPeerConnection): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(finish, GATHER_TIMEOUT_MS);
    function finish(): void {
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", check);
      resolve();
    }
    function check(): void {
      if (pc.iceGatheringState === "complete") finish();
    }
    pc.addEventListener("icegatheringstatechange", check);
  });
}

/**
 * Verbindung zu ColinTV: Angebot über den Briefkasten des Fernsehers, Antwort aus dem eigenen Briefkasten,
 * danach ein direkter WebRTC-Datenkanal. Der Server sieht keine Befehle.
 */
export class RemoteConnection {
  private pc: RTCPeerConnection | null = null;
  private channel: RTCDataChannel | null = null;
  private closed = false;
  private pingTimer: ReturnType<typeof setInterval> | undefined;
  private lastPong = 0;
  private partial: { listId: string; channels: RemoteChannel[] } | null = null;

  constructor(private readonly events: ConnectionEvents) {}

  /** Baut die Verbindung auf und meldet sich an. Wirft ConnectError mit verständlicher Meldung. */
  async open(room: string, auth: PairAuth, device: string): Promise<Welcome> {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.pc = pc;
    const channel = pc.createDataChannel(DATA_CHANNEL_LABEL, { ordered: true });
    this.channel = channel;

    let resolveWelcome: (w: Welcome) => void = () => undefined;
    let rejectWelcome: (e: ConnectError) => void = () => undefined;
    const welcome = new Promise<Welcome>((resolve, reject) => {
      resolveWelcome = resolve;
      rejectWelcome = reject;
    });
    const opened = new Promise<void>((resolve) => channel.addEventListener("open", () => resolve(), { once: true }));

    channel.addEventListener("message", (e: MessageEvent<unknown>) => {
      if (typeof e.data !== "string") return;
      let msg: unknown;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (!isTvToRemote(msg)) return;
      switch (msg.t) {
        case "welcome":
          resolveWelcome({ tv: msg.tv, deviceId: msg.deviceId, token: msg.token });
          break;
        case "denied":
          rejectWelcome(
            new ConnectError(
              "denied",
              msg.reason === "code"
                ? "Der Code stimmt nicht oder ist abgelaufen."
                : msg.reason === "version"
                  ? "ColinTV und die Fernbedienung passen nicht zusammen. Bitte beide aktualisieren."
                  : "Dieses Handy ist bei ColinTV nicht mehr gekoppelt.",
              msg.reason,
            ),
          );
          break;
        case "state":
          this.events.onState(msg.state);
          break;
        case "channels":
          this.receiveChannels(msg.listId, msg.part, msg.parts, msg.channels);
          break;
        case "revoked":
          this.events.onRevoked();
          break;
        case "pong":
          this.lastPong = Date.now();
          break;
      }
    });
    channel.addEventListener("close", () => this.lost());
    pc.addEventListener("connectionstatechange", () => {
      if (pc.connectionState === "failed") this.lost();
    });

    try {
      await pc.setLocalDescription(await pc.createOffer());
      await gathered(pc);
      const sdp = pc.localDescription?.sdp;
      if (!sdp) throw new ConnectError("network", "Die Verbindung konnte nicht vorbereitet werden.");

      const box = randomId();
      const id = randomId(16);
      await this.post(room, { type: "offer", id, from: box, sdp });
      const answer = await this.waitForAnswer(box, id);
      await pc.setRemoteDescription({ type: "answer", sdp: answer });

      await this.within(opened, OPEN_TIMEOUT_MS, new ConnectError("network", "Keine direkte Verbindung möglich. Sind Handy und Rechner im selben WLAN?"));
      this.send({ t: "hello", v: PROTOCOL_VERSION, auth, device });
      const result = await this.within(welcome, WELCOME_TIMEOUT_MS, new ConnectError("unanswered", "ColinTV hat nicht geantwortet."));
      this.lastPong = Date.now();
      this.pingTimer = setInterval(() => this.ping(), PING_MS);
      return result;
    } catch (err) {
      this.close();
      throw err instanceof ConnectError ? err : new ConnectError("network", "Die Verbindung zu ColinTV ist fehlgeschlagen.");
    }
  }

  send(message: RemoteToTv): boolean {
    if (this.channel?.readyState !== "open") return false;
    this.channel.send(JSON.stringify(message));
    return true;
  }

  get isOpen(): boolean {
    return !this.closed && this.channel?.readyState === "open";
  }

  close(): void {
    this.closed = true;
    clearInterval(this.pingTimer);
    this.channel?.close();
    this.pc?.close();
  }

  /** Lange Senderlisten kommen in Teilen (in Reihenfolge, der Kanal ist geordnet); jeder Teil erweitert die Liste. */
  private receiveChannels(listId: string, part: number, parts: number, channels: RemoteChannel[]): void {
    if (part === 0) this.partial = { listId, channels: [] };
    const p = this.partial;
    if (!p || p.listId !== listId) return;
    p.channels = [...p.channels, ...channels];
    this.events.onChannels(listId, p.channels);
    if (part >= parts - 1) this.partial = null;
  }

  private ping(): void {
    if (Date.now() - this.lastPong > PONG_TIMEOUT_MS) {
      this.lost();
      return;
    }
    this.send({ t: "ping" });
  }

  private lost(): void {
    if (this.closed) return;
    this.close();
    this.events.onLost();
  }

  private async post(box: string, message: unknown): Promise<void> {
    let res: Response;
    try {
      res = await fetch(`/api/mailbox/${box}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(message) });
    } catch {
      throw new ConnectError("network", "Keine Internetverbindung. Bitte WLAN prüfen.");
    }
    if (!res.ok) throw new ConnectError("server", await serverMessage(res));
  }

  private async waitForAnswer(box: string, id: string): Promise<string> {
    const until = Date.now() + ANSWER_TIMEOUT_MS;
    while (Date.now() < until) {
      if (this.closed) throw new ConnectError("network", "Abgebrochen.");
      await sleep(ANSWER_POLL_MS);
      let res: Response;
      try {
        res = await fetch(`/api/mailbox/${box}`, { cache: "no-store" });
      } catch {
        continue;
      }
      if (!res.ok) continue;
      const body: unknown = await res.json();
      const messages = typeof body === "object" && body !== null && "messages" in body && Array.isArray(body.messages) ? body.messages : [];
      for (const entry of messages) {
        const message: unknown = typeof entry === "object" && entry !== null && "message" in entry ? entry.message : null;
        if (!isSignalMessage(message) || message.id !== id) continue;
        if (message.type === "answer") return message.sdp;
        if (message.type === "reject") {
          throw message.reason === "busy"
            ? new ConnectError("busy", "Es sind schon zu viele Handys mit ColinTV verbunden.")
            : new ConnectError("network", "ColinTV konnte die Verbindung nicht annehmen.");
        }
      }
    }
    throw new ConnectError("unanswered", "ColinTV antwortet nicht. Läuft ColinTV auf dem Rechner?");
  }

  private within<T>(promise: Promise<T>, ms: number, error: ConnectError): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(error), ms);
      promise.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (err: unknown) => {
          clearTimeout(timer);
          reject(err);
        },
      );
    });
  }
}
