"use client";

import { useState, type ReactElement } from "react";
import type { RemoteChannel, RemoteKey, RemoteToTv, TvState } from "@/lib/protocol";
import { AppHeader, type ConnectionStatus } from "../AppHeader/AppHeader";
import { Button } from "../Button/Button";
import { ChannelPicker } from "../ChannelPicker/ChannelPicker";
import { ControlPad } from "../ControlPad/ControlPad";
import { Icon } from "../Icon/Icon";
import { InstallHint } from "../InstallHint/InstallHint";
import { Keypad } from "../Keypad/Keypad";
import { NowPlaying } from "../NowPlaying/NowPlaying";
import { Spinner } from "../Spinner/Spinner";
import styles from "./RemoteControl.module.css";

export interface RemoteControlProps {
  tv: string;
  status: ConnectionStatus;
  /** Grund, falls nicht verbunden */
  error: string | null;
  state: TvState | null;
  channels: { listId: string; items: RemoteChannel[] } | null;
  onSend: (message: RemoteToTv) => void;
  onReconnect: () => void;
  onForget: () => void;
}

type Tab = "keys" | "digits" | "channels";

const TABS: { id: Tab; label: string }[] = [
  { id: "keys", label: "Tasten" },
  { id: "digits", label: "Ziffern" },
  { id: "channels", label: "Sender" },
];

/** Die Fernbedienung: was läuft, Tasten, Ziffern und Senderliste. */
export function RemoteControl({ tv, status, error, state, channels, onSend, onReconnect, onForget }: RemoteControlProps): ReactElement {
  const [tab, setTab] = useState<Tab>("keys");
  const disabled = status !== "connected";
  const listChannels = channels && state && channels.listId === state.listId ? channels.items : null;
  const onKey = (key: RemoteKey): void => onSend({ t: "key", key });

  const forget = (): void => {
    if (window.confirm(`Fernbedienung von „${tv}“ trennen? Zum erneuten Verbinden musst du das Handy neu koppeln.`)) onForget();
  };

  // Auf breiten Bildschirmen steht die Senderliste immer daneben; dann zeigt links „Tasten“ statt „Sender“.
  const panelClass = (id: Tab): string => [styles.panel, tab === id ? styles.active : "", id === "keys" && tab === "channels" ? styles.wideFallback : ""].join(" ");

  return (
    <div className={styles.screen}>
      <AppHeader
        tv={tv}
        status={status}
        action={
          <Button variant="ghost" icon="unlink" onClick={forget}>
            Trennen
          </Button>
        }
      />

      {status !== "connected" ? (
        <div className={styles.banner} data-status={status} role="status">
          {status === "connecting" ? <Spinner /> : <Icon name="alert" size="sm" className={styles.bannerIcon} />}
          <span className={styles.bannerText}>{status === "connecting" ? `Verbinde mit ${tv} …` : (error ?? "Keine Verbindung zu ColinTV.")}</span>
          {status === "offline" ? (
            <Button variant="primary" icon="refresh" onClick={onReconnect}>
              Erneut verbinden
            </Button>
          ) : null}
        </div>
      ) : null}

      <main className={styles.layout}>
        <div className={styles.side}>
          <NowPlaying state={state} disabled={disabled} onMute={() => onKey("mute")} onVolume={(value) => onSend({ t: "volume", value })} />

          <div className={styles.tabs} role="group" aria-label="Ansicht">
            {TABS.map((t) => (
              <button key={t.id} type="button" className={styles.tab} data-tab={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>

          <div className={panelClass("keys")}>
            <ControlPad state={state} disabled={disabled} onKey={onKey} />
          </div>
          <div className={panelClass("digits")}>
            <Keypad channels={listChannels ?? []} disabled={disabled} onKey={onKey} />
          </div>
        </div>

        <div className={`${panelClass("channels")} ${styles.channelsPanel}`}>
          <ChannelPicker
            lists={state?.lists ?? []}
            listId={state?.listId ?? "all"}
            channels={listChannels}
            currentId={state?.channel?.id ?? null}
            disabled={disabled}
            onPlay={(channelId) => onSend({ t: "play", channelId })}
            onList={(listId) => onSend({ t: "list", listId })}
          />
        </div>
      </main>

      <InstallHint />
    </div>
  );
}
