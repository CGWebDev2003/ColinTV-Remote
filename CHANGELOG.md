# Changelog

Alle nennenswerten Änderungen an ColinTV Remote. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [Unreleased]

## [1.0.0] – 2026-12-12

### Added
- Fernbedienung für ColinTV als installierbare Web-App (PWA): Koppeln per QR-Code (auch mit dem Scanner in der App, wo der Browser QR-Codes erkennt) oder per sechsstelligem Code. Das Handy bleibt gekoppelt und verbindet sich beim Öffnen, beim Zurückkehren in die App und nach einem Netzwechsel von selbst.
- Tasten: Steuerkreuz mit OK, Zurück, letzter Sender, Programmguide, Senderliste, Programm +/−, Lautstärke +/−, Stumm, Vollbild und Miniplayer, mit Wiederholung beim Gedrückthalten und kurzem Vibrieren (Android).
- Zifferntasten mit Anzeige des Senders zur getippten Nummer.
- Anzeige von Sender, laufender Sendung mit Fortschritt und nächster Sendung sowie ein Lautstärkeregler.
- Senderliste der aktiven Liste mit Suche nach Name oder Nummer und Umschalten zwischen „Alle Sender“ und den Favoritenlisten; lange Listen werden seitenweise gezeigt.
- „Trennen“ meldet das Handy bei ColinTV ab.
- Hinweis zum Installieren auf dem Home-Bildschirm (Android: „Installieren“, iOS: Anleitung).
- Signalisierungs-API für den Verbindungsaufbau per WebRTC: Kopplungscodes (`/api/pairings`) und Briefkästen (`/api/mailbox/<box>`) im Vercel Runtime Cache, außerhalb von Vercel im Speicher. Mit Rate-Limits pro Absender und Größen- und Formatprüfung jeder Nachricht.
- Layout für Handy, Tablet und Desktop (ab 768 px Tasten und Senderliste nebeneinander), dunkles Design mit den Farben von ColinTV.
- Service Worker für den Start der installierten App; die API wird nie zwischengespeichert.

### Removed
- Vorlage von create-next-app (Startseite, Beispielbilder, Favicon).
