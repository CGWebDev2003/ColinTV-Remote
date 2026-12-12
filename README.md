# ColinTV Remote

Das Handy als Fernbedienung für [ColinTV](https://github.com/CGWebDev2003/ColinTV): eine Web-App (PWA), die sich auf den Home-Bildschirm legen lässt. Koppeln per QR-Code oder Zahlencode, dann umschalten, Lautstärke regeln, Ziffern tippen und Sender aus der Liste wählen.

<p>
  <img src="docs/screenshots/koppeln.webp" alt="Koppeln: Code vom Fernseher eingeben" width="24%">
  <img src="docs/screenshots/tasten.webp" alt="Tasten: laufende Sendung, Lautstärke, Steuerkreuz, Programm und Funktionstasten" width="24%">
  <img src="docs/screenshots/ziffern.webp" alt="Ziffern: Sendernummer eintippen" width="24%">
  <img src="docs/screenshots/sender.webp" alt="Sender: Liste mit Suche, der laufende Sender ist markiert" width="24%">
</p>

## So geht's

1. In ColinTV oben rechts auf das Handy-Symbol **Handy als Fernbedienung** klicken. Es erscheinen ein QR-Code und ein sechsstelliger Code (10 Minuten gültig).
2. Den QR-Code mit der Kamera des Handys scannen – oder diese App öffnen und den Code eintippen.
3. Fertig. Das Handy bleibt gekoppelt und verbindet sich beim nächsten Öffnen von selbst.

**Tipp:** Über „Zum Home-Bildschirm“ (iOS: Safari › Teilen) bzw. „App installieren“ (Android) liegt die Fernbedienung wie eine App auf dem Handy. Auf dem iPhone hat die installierte App einen eigenen Speicher: Dort einmal mit dem Zahlencode koppeln.

Handy und PC müssen im selben Netz sein. Gäste-WLANs, in denen sich Geräte nicht sehen, und Mobilfunk funktionieren nicht.

## Funktionen

- **Tasten:** Steuerkreuz mit OK, Zurück, letzter Sender, Programmguide, Senderliste, Programm +/−, Lautstärke +/−, Stumm, Vollbild, Miniplayer. Pfeile, Lautstärke und Programm wiederholen sich beim Gedrückthalten.
- **Ziffern:** Sendernummer tippen wie auf einer echten Fernbedienung, mit Anzeige des Sendernamens.
- **Was läuft:** Sender, Sendung mit Fortschritt, die nächste Sendung und ein Lautstärkeregler.
- **Sender:** die Senderliste der aktiven Liste in ColinTV zum Antippen, mit Suche nach Name oder Nummer und Umschalten zwischen „Alle Sender“ und den Favoritenlisten.
- **Trennen:** meldet das Handy bei ColinTV ab. In ColinTV lassen sich gekoppelte Handys unter Einstellungen › Fernbedienung entfernen.
- Auf Tablet und Desktop stehen Tasten und Senderliste nebeneinander.

![Fernbedienung im breiten Fenster: links Tasten, rechts die Senderliste](docs/screenshots/breit.webp)

## Wie es funktioniert

Eine Web-App auf HTTPS darf keine unverschlüsselte Verbindung ins Heimnetz öffnen. Darum sprechen Handy und ColinTV über **WebRTC** direkt miteinander; dieser Server vermittelt nur den Verbindungsaufbau:

- `POST /api/pairings` – ColinTV holt einen sechsstelligen Code für seinen Raum (10 Minuten gültig). `GET /api/pairings/<code>` löst ihn zum Raum auf, `DELETE` beendet ihn.
- `POST /api/mailbox/<box>`, `GET /api/mailbox/<box>` – Briefkästen für Verbindungsangebot und Antwort (je höchstens 20 Nachrichten, 60 Sekunden).
- Der QR-Code enthält `https://<diese-app>/#pair=<raum>.<code>`. Raum und Code stehen im Fragment und gehen beim Öffnen nicht an den Server; die App entfernt sie sofort aus der Adresse.

Danach laufen Tasten, Zustand und Senderliste verschlüsselt über einen Datenkanal direkt zwischen Handy und PC, nicht über den Server. Beim Koppeln vergibt ColinTV einen eigenen Schlüssel für das Handy; es speichert nur dessen Hash. Der Server zählt Anfragen pro Absender und begrenzt sie (Codes holen, Codes auflösen, Nachrichten).

Das Protokoll steht in `lib/protocol.ts` und ist eine wortgleiche Kopie von `shared/remote-protocol.ts` in ColinTV. Änderungen immer in beiden Repositories machen.

## Betrieb

**Vercel (empfohlen):** Repository importieren, fertig. Codes und Briefkästen liegen im [Vercel Runtime Cache](https://vercel.com/docs/runtime-cache); es sind keine Datenbank und keine Umgebungsvariablen nötig. Die Adresse der App trägt man in ColinTV unter **Einstellungen › Fernbedienung** ein (Standard: `https://colintv-remote.vercel.app`).

**Anderswo:** `npm run build && npm start` auf einem Server mit HTTPS. Ohne Vercel liegen Codes und Briefkästen im Speicher des Prozesses – das reicht für eine einzelne Instanz, nicht für mehrere parallel.

## Entwicklung

```bash
npm install
```

```bash
npm run dev
```

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver auf http://localhost:3000 (ohne Service Worker) |
| `npm run build` / `npm start` | Produktions-Build und Start |
| `npm test` | Unit-Tests (Vitest): Signalisierung, Rate-Limits, Kopplungsadresse |
| `npm run typecheck` | Routentypen erzeugen und TypeScript prüfen |
| `npm run lint` | ESLint |

Zum Ausprobieren mit ColinTV: `npm run build && npm start`, in ColinTV unter Einstellungen › Fernbedienung `http://localhost:3000` eintragen und die App im Browser auf demselben Rechner öffnen (`localhost` gilt als sicherer Ursprung). Vom Handy aus braucht es HTTPS, also z. B. eine Vercel-Vorschau.

Aufbau:

- `app/api/…` – Signalisierungs-Routen, Logik in `lib/signal/`.
- `lib/connection.ts` – WebRTC-Verbindung zum Fernseher, `lib/controller.ts` – Zustand der App (Kopplung, Wiederverbinden).
- `components/` – Oberfläche, je Komponente ein CSS-Modul; Design-Tokens in `app/globals.css`, Breakpoints in `styles/breakpoints.css`.
- `public/sw.js` – Service Worker für die installierte App (die API wird nie zwischengespeichert).
