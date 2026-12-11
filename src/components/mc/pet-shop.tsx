import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Coins, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { buyPet, updateProfile, walletQuery } from "@/lib/data";
import { PETS } from "@/lib/pets";
import { cn } from "@/lib/utils";
import { ProfilePet } from "./profile-pet";
import { useMe } from "./use-me";

export function PetShop() {
 const me=useMe(); const client=useQueryClient();const {data:wallet}=useSuspenseQuery(walletQuery(me.id));const [picked,setPicked]=useState<number|null>(null);
 const selected=PETS.find(p=>p.id===picked);const owned=selected?(wallet.ownedPets??[]).includes(selected.id):false;
 const refresh=()=>Promise.all([client.invalidateQueries({queryKey:["wallet"]}),client.invalidateQueries({queryKey:["me"]}),client.invalidateQueries({queryKey:["profile"]})]);
 const equip=useMutation({mutationFn:(id:number|null)=>updateProfile(me.id,{profile_pet:id}),onSuccess:async()=>{toast.success("Profil petin güncellendi");await refresh();},onError:(e)=>toast.error(e.message)});
 const buy=useMutation({mutationFn:buyPet,onSuccess:async(_,id)=>{toast.success("Pet satın alındı");await refresh();try{await updateProfile(me.id,{profile_pet:id});await refresh();toast.success("Pet satın alındı ve takıldı");}catch{toast.error("Pet satın alındı; koleksiyonundan takabilirsin");}},onError:(e)=>toast.error(e.message)});
 const busy=buy.isPending||equip.isPending;
 return <section aria-label="Pet marketi" className="space-y-5">
 {selected?<div className="flex flex-wrap items-center gap-4 border-b border-border pb-5"><ProfilePet id={selected.id} className="size-24"/><div><h2 className="font-bold">{selected.name}</h2><p className="mb-3 text-sm text-muted-foreground">{owned?"Koleksiyonunda":"100 jeton"}</p><Button disabled={busy||(owned?me.profile_pet===selected.id:wallet.balance<100)} onClick={()=>owned?equip.mutate(selected.id):buy.mutate(selected.id)}>{busy?<Loader2 className="animate-spin"/>:owned?<Check/>:<Coins/>}{owned?"Peti tak":"Satın al"}</Button>{!owned&&wallet.balance<100?<p className="mt-2 text-xs text-muted-foreground">{100-wallet.balance} jeton daha gerekli</p>:null}</div></div>:null}
 <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{PETS.map(p=><Button key={p.id} variant="ghost" aria-label={p.name} aria-pressed={picked===p.id} disabled={busy} onClick={()=>setPicked(p.id)} className={cn("h-40 min-w-0 flex-col gap-2 rounded-lg border px-1",picked===p.id?"border-primary bg-primary/10":"border-border bg-card")}><ProfilePet id={p.id}/><span className="w-full whitespace-normal text-center text-xs">{p.name}</span><span className="text-xs text-primary">{me.profile_pet===p.id?"Takılı":(wallet.ownedPets??[]).includes(p.id)?"Sende":"100 jeton"}</span></Button>)}</div>
 {me.profile_pet?<Button variant="secondary" disabled={busy} onClick={()=>equip.mutate(null)}>Peti kaldır</Button>:null}
 </section>;
}
