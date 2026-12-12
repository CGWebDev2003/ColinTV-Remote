import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import type { ReactNode } from "react";
import { ServiceWorker } from "@/components/ServiceWorker/ServiceWorker";
import "./globals.css";

// Beim Build heruntergeladen und selbst ausgeliefert: keine externen Font-Requests zur Laufzeit.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "ColinTV Remote",
  description: "Das Handy als Fernbedienung für ColinTV: umschalten, Lautstärke, Senderliste und was gerade läuft.",
  applicationName: "ColinTV Remote",
  appleWebApp: { capable: true, title: "ColinTV Remote", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#06090f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>): ReactNode {
  return (
    <html lang="de" className={`${inter.variable} ${outfit.variable}`}>
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
