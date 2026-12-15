/** Lets any screen ask the shell to open the post composer (the shell owns the dialog). */
const EVENT = "markchat:compose";
export type ComposeMode = "post" | "minecraft" | "video";

export function openComposer(mode: ComposeMode = "post"): void {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: mode }));
}

export function onComposeRequest(handle: (mode: ComposeMode) => void): () => void {
  const listener = (event: Event) => handle(event instanceof CustomEvent && (event.detail === "minecraft" || event.detail === "video") ? event.detail : "post");
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
