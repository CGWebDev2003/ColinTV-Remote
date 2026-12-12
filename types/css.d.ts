import "react";

// Eigene Custom Properties im style-Attribut (nur für dynamische Werte, z. B. den Füllstand eines Reglers).
declare module "react" {
  interface CSSProperties {
    [property: `--${string}`]: string | number | undefined;
  }
}
