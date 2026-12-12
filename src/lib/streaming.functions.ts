import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { streamDestinationsSchema } from "./streaming";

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
  return startStream(context.userId, data.destinations);
});
export const stopLive = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { stopStream } = await import("./streaming.server");
  return stopStream(context.userId);
});
