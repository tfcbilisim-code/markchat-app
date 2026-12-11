import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Permanently deletes the caller's own account, uploads included; profile rows cascade in the database. */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;
    for (let round = 0; round < 50; round += 1) {
      const { data, error } = await supabaseAdmin.storage.from("media").list(userId, { limit: 100 });
      if (error) throw new Error("Hesap silinemedi");
      if (!data || data.length === 0) break;
      const removed = await supabaseAdmin.storage.from("media").remove(data.map((file) => `${userId}/${file.name}`));
      if (removed.error) throw new Error("Hesap silinemedi");
    }
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) {
      console.error("deleteMyAccount", error.message);
      throw new Error("Hesap silinemedi");
    }
    return { ok: true };
  });
