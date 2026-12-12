import { useEffect, useState, useSyncExternalStore } from "react";

import { getRecordingState, IDLE_RECORDING, subscribeRecording } from "@/lib/recording-session";

/** The tab's screen recording plus the elapsed seconds while it runs (null when idle). */
export function useRecording() {
  const state = useSyncExternalStore(subscribeRecording, getRecordingState, () => IDLE_RECORDING);
  const [seconds, setSeconds] = useState<number | null>(null);
  const { startedAt } = state;
  useEffect(() => {
    if (startedAt === null) {
      setSeconds(null);
      return;
    }
    const tick = () => setSeconds((Date.now() - startedAt) / 1000);
    tick();
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  return { ...state, seconds: startedAt === null ? null : (seconds ?? 0) };
}
