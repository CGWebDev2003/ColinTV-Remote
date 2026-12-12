"use client";

import dynamic from "next/dynamic";
import type { ReactElement } from "react";
import { Splash } from "../Splash/Splash";

// Die Fernbedienung lebt ganz im Browser (Kopplung im lokalen Speicher, WebRTC): ohne Server-Rendering laden.
const RemoteApp = dynamic(() => import("../RemoteApp/RemoteApp"), { ssr: false, loading: () => <Splash /> });

export function RemoteLoader(): ReactElement {
  return <RemoteApp />;
}
