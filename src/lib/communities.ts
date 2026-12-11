/** Community permission rules mirrored from the database (community_can and the message trigger). */
export type CommunityPerm = "community" | "channels" | "stickers" | "messages";
export type RoleFlags = { manage_community: boolean; manage_channels: boolean; manage_stickers: boolean; manage_messages: boolean };

export const PERMISSIONS = [
  { key: "manage_community", label: "Topluluğu düzenle", hint: "Ad, açıklama, logo ve banner" },
  { key: "manage_channels", label: "Kanalları yönet", hint: "Kanal ekle, sil, kilitle, arka plan seç" },
  { key: "manage_stickers", label: "Stickerları yönet", hint: "Sticker ekle ve sil" },
  { key: "manage_messages", label: "Mesajları sil", hint: "Başkalarının mesajlarını kaldır" },
] as const satisfies readonly { key: keyof RoleFlags; label: string; hint: string }[];

/** The owner can do everything; a member can do what any of their roles allows. */
export function communityPerms(isOwner: boolean, myRoles: RoleFlags[]): Record<CommunityPerm, boolean> {
  return {
    community: isOwner || myRoles.some((r) => r.manage_community),
    channels: isOwner || myRoles.some((r) => r.manage_channels),
    stickers: isOwner || myRoles.some((r) => r.manage_stickers),
    messages: isOwner || myRoles.some((r) => r.manage_messages),
  };
}

/** An open channel is writable by every member; a locked one only by channel managers and the roles it lists. */
export function canWriteChannel(channel: { locked: boolean; write_role_ids: string[] }, canManageChannels: boolean, myRoleIds: string[]): boolean {
  if (!channel.locked || canManageChannels) return true;
  return myRoleIds.some((id) => channel.write_role_ids.includes(id));
}

export const ROLE_COLORS = [
  { id: "orange", label: "Turuncu", className: "text-nav-feed" },
  { id: "blue", label: "Mavi", className: "text-nav-discover" },
  { id: "green", label: "Yeşil", className: "text-nav-team" },
  { id: "pink", label: "Pembe", className: "text-nav-messages" },
  { id: "yellow", label: "Sarı", className: "text-nav-profile" },
  { id: "purple", label: "Mor", className: "text-nav-settings" },
] as const;

export function roleColorClass(color: string): string {
  return ROLE_COLORS.find((c) => c.id === color)?.className ?? "text-primary";
}

export const CHANNEL_BACKGROUNDS = [
  { id: "plain", label: "Düz", className: "bg-background" },
  { id: "orange", label: "Turuncu", className: "bg-primary/10" },
  { id: "forest", label: "Orman", className: "bg-success/10" },
  { id: "ocean", label: "Okyanus", className: "bg-nav-discover/10" },
] as const;
