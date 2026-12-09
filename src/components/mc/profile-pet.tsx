import { petById } from "@/lib/pets";
import { cn } from "@/lib/utils";

export function ProfilePet({ id, className }: { id: number | null | undefined; className?: string }) {
  const pet = petById(id);
  if (!pet) return null;
  return <img src={pet.url} alt={pet.name} className={cn("size-16 shrink-0 object-contain", className)} />;
}
