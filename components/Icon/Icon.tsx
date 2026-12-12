import type { ReactElement } from "react";
import styles from "./Icon.module.css";

// Linien-Icons im Stil von ColinTV (24er-Raster, Strich statt Fläche).
const PATHS = {
  up: "M5.5 15.5 12 9l6.5 6.5",
  down: "M5.5 8.5 12 15l6.5-6.5",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  volume: "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12",
  mute: "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5",
  fullscreen: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  fullscreenExit: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5",
  miniPlayer: "M20.5 11V5h-17v14H10M13.5 14h7v5.5h-7z",
  guide: "M3.5 5.5h17v13h-17zM3.5 10h17M9 5.5v13M14.5 10v8.5",
  list: "M8.5 6.5h12M8.5 12h12M8.5 17.5h12M4 6.5h.01M4 12h.01M4 17.5h.01",
  back: "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
  previous: "M12 21a9 9 0 1 0-9-9M3 12V7M3 12h5M12 7.5V12l3 2",
  keypad: "M5 4h.01M12 4h.01M19 4h.01M5 10h.01M12 10h.01M19 10h.01M5 16h.01M12 16h.01M19 16h.01M12 21h.01",
  remote: "M8.5 2.5h7a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM12 6.5h.01M10 10.5h4M10 13.5h4M11 18h2",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5M20 14v2.5M14 18v2M17 17.5h3V20h-2.5",
  check: "M5 12.5l4.5 4.5L19 7.5",
  alert: "M12 3.5 2.5 20h19zM12 10v4.5M12 17.5h.01",
  close: "M6 6l12 12M18 6 6 18",
  search: "M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20.5 20.5l-5-5",
  star: "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z",
  tv: "M3.5 7h17v12h-17zM8 3l4 4 4-4",
  refresh: "M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4",
  unlink: "M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1M3 3l18 18",
  download: "M12 4v11M7 10.5l5 5 5-5M5 19.5h14",
} as const;

export type IconName = keyof typeof PATHS;

export interface IconProps {
  name: IconName;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Icon({ name, size = "md", className }: IconProps): ReactElement {
  return (
    <svg className={[styles.icon, styles[size], className ?? ""].join(" ")} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
