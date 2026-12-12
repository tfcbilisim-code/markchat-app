import { describe, expect, it } from "vitest";

import { alertedPosts, shouldAlertNewMessage } from "@/lib/notifications";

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

describe("profile post alerts", () => {
  const alerts = [{ target_id: "a", created_at: "2026-12-10T10:00:00Z" }];
  it("notifies only about posts shared after alerts were turned on", () => {
    const posts = [
      { id: "old", author_id: "a", created_at: "2026-12-09T10:00:00Z" },
      { id: "new", author_id: "a", created_at: "2026-12-11T10:00:00Z" },
    ];
    expect(alertedPosts(posts, alerts).map((p) => p.id)).toEqual(["new"]);
  });
  it("ignores players whose alerts are off", () => {
    expect(alertedPosts([{ id: "x", author_id: "b", created_at: "2026-12-11T10:00:00Z" }], alerts)).toEqual([]);
  });
});
