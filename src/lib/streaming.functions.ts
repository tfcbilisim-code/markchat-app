import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { streamDestinationsSchema, watchStreamSchema } from "./streaming";

export const liveStatus = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.rpc("is_banned");
  if (error || data) throw new Error("Bu hesap yayın açamaz.");
  const { streamStatus } = await import("./streaming.server");
  return streamStatus(context.userId);
});
export const joinLive = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.rpc("is_banned");
  if (error || data) throw new Error("Bu hesap yayın açamaz.");
  const { joinStream } = await import("./streaming.server");
  return joinStream(context.userId);
});
export const startLive = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d) => streamDestinationsSchema.parse(d)).handler(async ({ context, data }) => {
  const banned = await context.supabase.rpc("is_banned");
  if (banned.error || banned.data) throw new Error("Bu hesap yayın açamaz.");
  const { startStream } = await import("./streaming.server");
  return startStream(context.userId, data.destinations, data.title);
});
export const stopLive = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { stopStream } = await import("./streaming.server");
  return stopStream(context.userId);
});

/** Players who are on air right now, without anyone the caller has a block with. */
export const listLive = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const banned = await context.supabase.rpc("is_banned");
  if (banned.error || banned.data) return [];
  const { liveRooms } = await import("./streaming.server");
  const rooms = await liveRooms();
  if (rooms.length === 0) return [];
  const { data: people, error } = await context.supabase.from("profiles")
    .select("id, username, display_name, avatar_url, avatar_frame").in("id", rooms.map((r) => r.userId));
  if (error || !people) return [];
  const blocked = await Promise.all(people.map((p) => p.id === context.userId ? Promise.resolve({ data: false, error: null }) : context.supabase.rpc("blocked_with", { _other: p.id })));
  return people.filter((_, i) => !blocked[i]?.error && !blocked[i]?.data).map((p) => ({
    userId: p.id, username: p.username, display_name: p.display_name, avatar_url: p.avatar_url, avatar_frame: p.avatar_frame,
    title: rooms.find((r) => r.userId === p.id)?.title ?? "",
  }));
});
export const watchLive = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d) => watchStreamSchema.parse(d)).handler(async ({ context, data }) => {
  const banned = await context.supabase.rpc("is_banned");
  if (banned.error || banned.data) throw new Error("Bu hesap yayın izleyemez.");
  if (data.userId !== context.userId) {
    const blocked = await context.supabase.rpc("blocked_with", { _other: data.userId });
    if (blocked.error || blocked.data) return { live: false as const };
  }
  const { watchStream } = await import("./streaming.server");
  return watchStream(context.userId, data.userId);
});
