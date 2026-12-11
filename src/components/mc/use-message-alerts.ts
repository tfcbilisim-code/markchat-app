import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { notificationSettingsQuery, unreadCountQuery } from "@/lib/data";
import { DEFAULT_NOTIFICATION_SETTINGS, shouldAlertNewMessage } from "@/lib/notifications";

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
    osc.onended = () => void ctx.close();
  } catch {
    // Browsers may block sound before the first tap; the on-screen alert still shows.
  }
}

/** Shows an alert (and plays a sound) when a new message arrives, following the user's notification settings. */
export function useMessageAlerts(meId: string) {
  const navigate = useNavigate();
  const onMessagesPage = useLocation({ select: (location) => location.pathname.startsWith("/mesajlar") });
  const { data: unread } = useQuery(unreadCountQuery(meId));
  const { data: settings = DEFAULT_NOTIFICATION_SETTINGS } = useQuery(notificationSettingsQuery(meId));
  const previous = useRef<number | undefined>(undefined);

  useEffect(() => {
    const before = previous.current;
    previous.current = unread;
    if (!shouldAlertNewMessage(before, unread, settings.message_alerts, onMessagesPage)) return;
    toast("Yeni mesajın var", { action: { label: "Aç", onClick: () => void navigate({ to: "/mesajlar" }) } });
    if (settings.message_sound) beep();
    // Only a change in the unread count may raise an alert.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);
}
