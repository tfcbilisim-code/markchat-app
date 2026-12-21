import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { isBanDuration, moderationProblem } from "./moderation";

/** Permanently deletes the caller's own account, uploads included; profile rows cascade in the database. */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { removeAccount } = await import("./account.server");
    await removeAccount(context.userId);
    return { ok: true };
  });

type Caller = { userId: string; supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null; error: unknown }> } };

/** Throws unless the caller is an admin and the target is another, non-admin account. */
async function requireModerator(context: Caller, targetId: string): Promise<void> {
  const [caller, target] = await Promise.all([
    context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
    context.supabase.rpc("has_role", { _user_id: targetId, _role: "admin" }),
  ]);
  if (caller.error || target.error) throw new Error("Yetki kontrol edilemedi");
  const problem = moderationProblem(caller.data === true, target.data === true, context.userId === targetId);
  if (problem) throw new Error(problem);
}

/** Admin only: bans an account for a set time or for good, or lifts the ban. */
export const adminSetBan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), banned: z.boolean(), hours: z.number().int().refine(isBanDuration, "Geçersiz ban süresi").nullable().default(null) }).parse(d))
  .handler(async ({ context, data }) => {
    await requireModerator(context, data.userId);
    const { setAccountBan } = await import("./account.server");
    await setAccountBan(data.userId, data.banned, context.userId, data.hours);
    return { ok: true };
  });

/** Admin only: permanently deletes another player's account. */
export const adminDeleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await requireModerator(context, data.userId);
    const { removeAccount } = await import("./account.server");
    await removeAccount(data.userId);
    return { ok: true };
  });
