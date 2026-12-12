import type { BeforeInstallPromptEvent } from "@/lib/browser";

// „App installieren“ (Chrome/Edge/Samsung): Das Ereignis kommt oft schon vor der Oberfläche an,
// darum wird es früh abgefangen und hier aufgehoben.

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

/** Früh aufrufen (Layout); gibt eine Aufräumfunktion zurück. */
export function captureInstallPrompt(): () => void {
  const onPrompt = (e: BeforeInstallPromptEvent): void => {
    e.preventDefault();
    deferred = e;
    emit();
  };
  const onInstalled = (): void => {
    deferred = null;
    emit();
  };
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

export function subscribeInstallPrompt(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function canPromptInstall(): boolean {
  return deferred !== null;
}

/** Zeigt den Installationsdialog des Browsers; true, wenn installiert wurde. */
export async function promptInstall(): Promise<boolean> {
  const event = deferred;
  if (!event) return false;
  deferred = null;
  emit();
  await event.prompt();
  const choice = await event.userChoice;
  return choice.outcome === "accepted";
}
