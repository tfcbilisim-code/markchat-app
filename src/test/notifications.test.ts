import { describe, expect, it } from "vitest";

import { shouldAlertNewMessage } from "@/lib/notifications";

describe("new message alert", () => {
  it("alerts when the unread count rises", () => {
    expect(shouldAlertNewMessage(1, 2, true, false)).toBe(true);
  });
  it("stays silent when alerts are turned off", () => {
    expect(shouldAlertNewMessage(1, 2, false, false)).toBe(false);
  });
  it("stays silent on first load, on the messages page and when messages are read", () => {
    expect(shouldAlertNewMessage(undefined, 3, true, false)).toBe(false);
    expect(shouldAlertNewMessage(1, 2, true, true)).toBe(false);
    expect(shouldAlertNewMessage(2, 0, true, false)).toBe(false);
  });
});
