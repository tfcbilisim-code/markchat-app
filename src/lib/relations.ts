/** Labels a player can give to people on their own profile. Kinds match the profile_relations table. */
export const RELATION_KINDS = [
  { id: "best_friend", label: "En iyi arkadaş" },
  { id: "friend", label: "Arkadaş" },
  { id: "soulmate", label: "Can dostu" },
  { id: "sibling", label: "Kardeş" },
  { id: "moderator", label: "Moderatör" },
] as const;

export type RelationKind = (typeof RELATION_KINDS)[number]["id"];
export const MAX_RELATIONS = 20;

export function relationLabel(kind: string): string {
  return RELATION_KINDS.find((k) => k.id === kind)?.label ?? "Arkadaş";
}

export function isRelationKind(value: string): value is RelationKind {
  return RELATION_KINDS.some((k) => k.id === value);
}
