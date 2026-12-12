"use client";

import { useState, type ReactElement } from "react";
import type { RemoteChannel, RemoteList } from "@/lib/protocol";
import { ChannelLogo } from "../ChannelLogo/ChannelLogo";
import { Icon } from "../Icon/Icon";
import { Spinner } from "../Spinner/Spinner";
import styles from "./ChannelPicker.module.css";

export interface ChannelPickerProps {
  /** Favoritenlisten von ColinTV */
  lists: RemoteList[];
  /** Aktive Liste in ColinTV ('all' = alle Sender) */
  listId: string;
  /** Sender der aktiven Liste; null, solange sie noch übertragen wird */
  channels: RemoteChannel[] | null;
  currentId: string | null;
  disabled: boolean;
  onPlay: (channelId: string) => void;
  onList: (listId: string) => void;
}

/** ID der Liste „Alle Sender“ in ColinTV */
const ALL_LIST_ID = "all";
/** Große Playlists nicht auf einmal rendern; die Suche findet alles. */
const PAGE = 200;

function matches(channel: RemoteChannel, query: string): boolean {
  if (query === "") return true;
  if (/^\d+$/.test(query)) return String(channel.number).startsWith(query);
  return channel.name.toLocaleLowerCase("de").includes(query);
}

/** Senderliste zum Antippen, mit Listenwahl und Suche. */
export function ChannelPicker({ lists, listId, channels, currentId, disabled, onPlay, onList }: ChannelPickerProps): ReactElement {
  const [query, setQuery] = useState("");
  const [more, setMore] = useState<{ key: string; count: number }>({ key: "", count: PAGE });
  const needle = query.trim().toLocaleLowerCase("de");
  const filterKey = `${listId}\n${needle}`;
  const count = more.key === filterKey ? more.count : PAGE;
  const found = channels?.filter((c) => matches(c, needle)) ?? [];
  const shown = found.slice(0, count);
  const allLists: RemoteList[] = [{ id: ALL_LIST_ID, name: "Alle Sender" }, ...lists];

  return (
    <section className={styles.picker} aria-label="Sender">
      {lists.length > 0 ? (
        <div className={styles.lists} role="group" aria-label="Liste">
          {allLists.map((list) => (
            <button key={list.id} type="button" className={styles.listChip} aria-pressed={list.id === listId} disabled={disabled} onClick={() => onList(list.id)}>
              {list.id === ALL_LIST_ID ? null : <Icon name="star" size="sm" />}
              <span className={styles.listName}>{list.name}</span>
            </button>
          ))}
        </div>
      ) : null}

      <label className={styles.search}>
        <Icon name="search" size="sm" className={styles.searchIcon} />
        <span className={styles.visuallyHidden}>Sender suchen</span>
        <input
          className={styles.searchInput}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Name oder Nummer"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
      </label>

      {channels === null ? (
        <div className={styles.empty}>
          <Spinner label="Senderliste wird geladen" />
          <span>Senderliste wird geladen …</span>
        </div>
      ) : found.length === 0 ? (
        <p className={styles.empty}>{channels.length === 0 ? "Diese Liste ist leer." : "Kein Sender gefunden."}</p>
      ) : (
        <ul className={styles.channels}>
          {shown.map((channel) => {
            const current = channel.id === currentId;
            return (
              <li key={channel.id} className={styles.item}>
                <button type="button" className={styles.channel} aria-current={current || undefined} disabled={disabled} onClick={() => onPlay(channel.id)}>
                  <span className={styles.number}>{channel.number}</span>
                  <ChannelLogo name={channel.name} logo={channel.logo} size="sm" />
                  <span className={styles.name}>{channel.name}</span>
                  {current ? <span className={styles.live}>Läuft</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {found.length > shown.length ? (
        <button type="button" className={styles.more} onClick={() => setMore({ key: filterKey, count: count + PAGE })}>
          Weitere Sender anzeigen ({found.length - shown.length})
        </button>
      ) : null}
    </section>
  );
}
