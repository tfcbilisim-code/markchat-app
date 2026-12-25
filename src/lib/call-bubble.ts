type CallBubbleState = { active: boolean; path: string };

declare global {
  interface Window {
    __mcCallState?: CallBubbleState;
  }
}

/** Reports whether a 1-to-1 or voice-room call is active so the Android overlay can show the green call bubble. */
export function setCallBubbleState(active: boolean, path?: string) {
  if (typeof window === "undefined") return;
  window.__mcCallState = {
    active,
    path: path ?? window.location.pathname + window.location.search,
  };
}
