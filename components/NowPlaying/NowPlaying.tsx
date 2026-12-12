"use client";

import { useEffect, useState, type ReactElement } from "react";
import type { TvState } from "@/lib/protocol";
import { ChannelLogo } from "../ChannelLogo/ChannelLogo";
import { KeyButton } from "../KeyButton/KeyButton";
import styles from "./NowPlaying.module.css";

export interface NowPlayingProps {
  state: TvState | null;
  disabled: boolean;
  onVolume: (value: number) => void;
  onMute: () => void;
}

const TICK_MS = 30_000;
const VIEW_LABELS = { guide: "Programmführer offen", settings: "Einstellungen offen" } as const;

const clock = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" });

function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** Was gerade auf ColinTV läuft, mit Fortschritt, nächster Sendung und Lautstärke. */
export function NowPlaying({ state, disabled, onVolume, onMute }: NowPlayingProps): ReactElement {
  const now = useNow();
  // Während des Ziehens zeigt der Regler den eigenen Wert, nicht das Echo von ColinTV.
  const [draft, setDraft] = useState<number | null>(null);
  const channel = state?.channel ?? null;
  const programme = state?.now ?? null;
  const progress = programme && programme.stop > programme.start ? Math.min(1, Math.max(0, (now - programme.start) / (programme.stop - programme.start))) : null;
  const volume = draft ?? Math.round((state?.volume ?? 0) * 100);
  const muted = state?.muted ?? false;
  const badges = [state && state.view !== "tv" ? VIEW_LABELS[state.view] : null, state?.fullscreen ? "Vollbild" : null, state?.mini ? "Mini-Player" : null].filter((b) => b !== null);

  return (
    <section className={styles.card} aria-label="Läuft gerade">
      <div className={styles.channel}>
        {channel ? <ChannelLogo name={channel.name} logo={channel.logo} /> : <span className={styles.placeholderLogo} aria-hidden="true" />}
        <div className={styles.info}>
          <p className={styles.channelName}>
            {channel ? (
              <>
                <span className={styles.number}>{channel.number}</span> {channel.name}
              </>
            ) : state ? (
              "Kein Sender ausgewählt"
            ) : (
              "Warte auf ColinTV …"
            )}
          </p>
          <p className={styles.title}>{programme ? programme.title : channel ? "Keine Programminfo" : "Sender unter „Sender“ antippen"}</p>
          {programme ? (
            <p className={styles.time}>
              {clock.format(programme.start)} – {clock.format(programme.stop)}
            </p>
          ) : null}
        </div>
      </div>

      {progress !== null ? (
        <div className={styles.progress} role="progressbar" aria-label="Fortschritt der Sendung" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <span className={styles.progressBar} style={{ inlineSize: `${progress * 100}%` }} />
        </div>
      ) : null}

      {state?.next ? (
        <p className={styles.next}>
          <span className={styles.nextLabel}>Danach</span> {clock.format(state.next.start)} {state.next.title}
        </p>
      ) : null}

      {badges.length > 0 ? (
        <ul className={styles.badges} aria-label="Ansicht auf ColinTV">
          {badges.map((badge) => (
            <li key={badge} className={styles.badge}>
              {badge}
            </li>
          ))}
        </ul>
      ) : null}

      <div className={styles.volume}>
        <KeyButton label={muted ? "Ton an" : "Stumm"} icon={muted ? "mute" : "volume"} variant="flat" pressed={muted} disabled={disabled} onPress={onMute} />
        <input
          className={styles.slider}
          type="range"
          min={0}
          max={100}
          step={1}
          value={volume}
          disabled={disabled}
          aria-label="Lautstärke"
          aria-valuetext={`${volume} %${muted ? ", stumm" : ""}`}
          style={{ "--fill": `${volume}%` }}
          onChange={(e) => {
            const value = Number(e.currentTarget.value);
            setDraft(value);
            onVolume(value / 100);
          }}
          onPointerUp={() => setDraft(null)}
          onPointerCancel={() => setDraft(null)}
          onKeyUp={() => setDraft(null)}
          onBlur={() => setDraft(null)}
        />
        <span className={styles.volumeValue} aria-hidden="true">
          {volume}
        </span>
      </div>
    </section>
  );
}
