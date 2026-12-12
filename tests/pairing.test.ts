import { describe, expect, it } from "vitest";
import { deviceName } from "@/lib/pairing";
import { formatPairingCode, pairingUrl, parsePairingHash } from "@/lib/protocol";

const ROOM = "AbC-def_0123456789xyz";

describe("Kopplungsadresse aus dem QR-Code", () => {
  it("überträgt Raum und Code im Fragment und liest sie zurück", () => {
    const url = pairingUrl("https://remote.example/", ROOM, "042137");
    expect(url).toBe(`https://remote.example/#pair=${ROOM}.042137`);
    expect(parsePairingHash(new URL(url).hash)).toEqual({ room: ROOM, code: "042137" });
  });

  it("verwirft fremde oder kaputte Fragmente", () => {
    expect(parsePairingHash("")).toBeNull();
    expect(parsePairingHash("#pair=kurz.123456")).toBeNull();
    expect(parsePairingHash(`#pair=${ROOM}.12345`)).toBeNull();
    expect(parsePairingHash(`#pair=${ROOM}.1234567`)).toBeNull();
    expect(parsePairingHash(`#other=${ROOM}.123456`)).toBeNull();
  });

  it("zeigt den Code in zwei Dreiergruppen", () => {
    expect(formatPairingCode("123456")).toBe("123 456");
  });
});

describe("Gerätename für ColinTV", () => {
  it("erkennt gängige Handys", () => {
    expect(deviceName("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15")).toBe("iPhone");
    expect(deviceName("Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005) AppleWebKit/537.36")).toBe("Pixel 8");
    expect(deviceName("Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36")).toBe("Android-Handy");
  });

  it("fällt sonst auf eine allgemeine Bezeichnung zurück", () => {
    expect(deviceName("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("Windows-PC");
    expect(deviceName("")).toBe("Handy");
  });
});
