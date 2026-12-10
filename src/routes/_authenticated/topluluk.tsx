import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Plus, Search, Users, ArrowRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useMe } from "@/components/mc/use-me";
import { communitiesQuery, createCommunity, joinCommunity, meQuery } from "@/lib/data";

export const Route=createFileRoute("/_authenticated/topluluk")({loader:async({context})=>{const me=await context.queryClient.ensureQueryData(meQuery);await context.queryClient.ensureQueryData(communitiesQuery(me.id,""));},head:()=>({meta:[{title:"Topluluklar — MarkChat"},{name:"description",content:"Oyuncu topluluklarını keşfet, grup oluştur ve birlikte sohbet et."},{property:"og:title",content:"Topluluklar — MarkChat"},{property:"og:description",content:"Oyuncu grupları ve toplulukları."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"}]}),component:Communities});
function Communities(){
 const me=useMe();const client=useQueryClient();const navigate=useNavigate();const [search,setSearch]=useState("");const [creating,setCreating]=useState(false);const [mine,setMine]=useState(false);const [name,setName]=useState("");const [description,setDescription]=useState("");const [kind,setKind]=useState<"group"|"community">("community");
 const {data:rooms}=useSuspenseQuery(communitiesQuery(me.id,search));
 const create=useMutation({mutationFn:()=>createCommunity(me.id,name.trim(),description.trim(),kind,""),onSuccess:async(id)=>{await client.invalidateQueries({queryKey:["communities"]});await navigate({to:"/topluluklar/$communityId",params:{communityId:id}});},onError:(e)=>toast.error(e.message)});
 const join=useMutation({mutationFn:(id:string)=>joinCommunity(me.id,id,true),onSuccess:()=>client.invalidateQueries({queryKey:["communities"]}),onError:(e)=>toast.error(e.message)});
 const visible=mine?rooms.filter(r=>r.joined):rooms;
 return <div className="mx-auto max-w-3xl space-y-5"><header className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Topluluklar</h1><Button onClick={()=>setCreating(!creating)}><Plus/>Oluştur</Button></header>
 {creating?<form className="space-y-4 border-y border-border py-5" onSubmit={e=>{e.preventDefault();if(name.trim().length>=2)create.mutate();}}><h2 className="font-bold">Yeni {kind==="group"?"grup":"topluluk"}</h2><div className="flex gap-2"><Button type="button" variant={kind==="community"?"secondary":"ghost"} onClick={()=>setKind("community")}>Topluluk</Button><Button type="button" variant={kind==="group"?"secondary":"ghost"} onClick={()=>setKind("group")}>Grup</Button></div><Label htmlFor="community-name">Ad</Label><Input id="community-name" value={name} onChange={e=>setName(e.target.value)} maxLength={60} minLength={2} required/><Label htmlFor="community-description">Açıklama</Label><Textarea id="community-description" value={description} onChange={e=>setDescription(e.target.value)} maxLength={500}/><Button disabled={create.isPending||name.trim().length<2} type="submit">Oluştur ve katıl</Button></form>:null}
 <div className="relative"><Search className="absolute left-3 top-3 size-4 text-muted-foreground"/><Input aria-label="Topluluk ara" placeholder="Topluluk veya grup ara…" className="pl-9" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="flex gap-2"><Button variant={mine?"ghost":"secondary"} onClick={()=>setMine(false)}>Keşfet</Button><Button variant={mine?"secondary":"ghost"} onClick={()=>setMine(true)}>Katıldıklarım</Button></div>
 {visible.length===0?<p className="py-12 text-center text-muted-foreground">Henüz topluluk yok.</p>:<div className="divide-y divide-border">{visible.map(r=><article key={r.id} className="flex flex-wrap items-center gap-3 py-5"><Users className="size-9 text-primary"/><div className="min-w-0 flex-1"><h2 className="break-words font-bold">{r.name}</h2><p className="text-xs text-primary">{r.kind==="group"?"Grup":"Topluluk"}</p><p className="mt-1 break-words text-sm text-muted-foreground">{r.description}</p></div>{r.joined?<Button asChild variant="secondary"><Link to="/topluluklar/$communityId" params={{communityId:r.id}}>Sohbet<ArrowRight/></Link></Button>:<Button disabled={join.isPending} onClick={()=>join.mutate(r.id)}>Katıl</Button>}</article>)}</div>}
 </div>;
}
