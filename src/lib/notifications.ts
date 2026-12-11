/** Whether a rise in the unread count should raise the in-app "new message" alert. */
export function shouldAlertNewMessage(
  before: number | undefined,
  now: number | undefined,
  enabled: boolean,
  onMessagesPage: boolean,
): boolean {
  if (!enabled || onMessagesPage) return false;
  if (before === undefined || now === undefined) return false;
  return now > before;
}

export const DEFAULT_NOTIFICATION_SETTINGS = { message_alerts: true, message_sound: true };
