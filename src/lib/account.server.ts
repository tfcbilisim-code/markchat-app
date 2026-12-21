import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Removes an account's uploads and then the account itself; profile rows cascade in the database. */
export async function removeAccount(userId: string): Promise<void> {
  // Images of NFTs this user created and sold now belong to other players and must stay.
  const sold = await supabaseAdmin.from("nfts").select("image_path").like("image_path", `${userId}/%`).neq("owner_id", userId);
  if (sold.error) throw new Error("Hesap silinemedi");
  const keep = new Set(sold.data.map((row) => row.image_path));
  for (let offset = 0; offset < 5000; ) {
    const { data, error } = await supabaseAdmin.storage.from("media").list(userId, { limit: 100, offset });
    if (error) throw new Error("Hesap silinemedi");
    if (!data || data.length === 0) break;
    const paths = data.map((file) => `${userId}/${file.name}`).filter((path) => !keep.has(path));
    offset += data.length - paths.length;
    if (paths.length === 0) continue;
    const removed = await supabaseAdmin.storage.from("media").remove(paths);
    if (removed.error) throw new Error("Hesap silinemedi");
  }
  const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (error) {
    console.error("removeAccount", error.message);
    throw new Error("Hesap silinemedi");
  }
}
