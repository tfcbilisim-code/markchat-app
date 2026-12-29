import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { profilePageQuery, walletQuery, xpQuery } from "@/lib/data";
import { useMe } from "./use-me";
import { SidebarIcon } from "./sidebar-icon";
import { LevelBar } from "./level-bar";
import { UserBadges } from "./user-badges";
import { useMediaUrl, UserAvatar } from "./user-avatar";

export function SidebarProfile({ onOpen, onSignIn }: { onOpen?: () => void; onSignIn?: () => void }) {
 const me=useMe();
 const cover=useMediaUrl(me.is_guest?null:me.cover_url);
 const xp=useQuery({...xpQuery(me.id),enabled:!me.is_guest});
 const page=useQuery({...profilePageQuery(me.id,me.username),enabled:!me.is_guest});
 const wallet=useQuery({...walletQuery(me.id),enabled:!me.is_guest});
 if (me.is_guest) {
  return (
   <section aria-label="Hesap oluştur" className="bg-sidebar-cover px-5 pb-6 pt-12 text-foreground lg:pt-6">
    <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-muted-foreground"><User className="size-8" aria-hidden="true" /></span>
    <p className="mt-4 text-xl font-bold">Hesabın yok</p>
    <p className="mt-1 text-sm text-muted-foreground">Profilini açmak, paylaşmak ve sohbet etmek için hesap oluştur.</p>
    <Button className="mt-4 w-full rounded-full font-bold" onClick={onSignIn}>Hesap oluştur</Button>
   </section>
  );
 }
 return <section aria-label="Profil özeti" className="relative isolate bg-sidebar-cover text-foreground">
  {cover?<img src={cover} alt="Profil arka planı" className="pointer-events-none absolute inset-0 -z-10 size-full object-cover opacity-25"/>:null}
  <div className="flex flex-wrap justify-end gap-2 px-4 pb-4 pt-12 lg:pt-4">
   <Button asChild variant="secondary" size="sm" className="gap-1.5 rounded-md px-2"><Link to="/hediyeler" onClick={onOpen}><SidebarIcon name="gift" className="size-5"/>Hediyeler</Link></Button>
   <Button asChild variant="secondary" size="sm" className="gap-1.5 rounded-md px-2"><Link to="/magaza" onClick={onOpen} aria-label="Jetonlarım"><SidebarIcon name="coin" className="size-5"/><span className="tabular-nums">{wallet.data?Math.max(0,wallet.data.balance).toLocaleString("tr-TR"):"—"}</span><span className="sr-only"> jeton</span><SidebarIcon name="plus" className="size-5"/></Link></Button>
  </div>
  <Button asChild variant="ghost" className="h-auto w-full justify-start rounded-none px-5 pb-6 pt-4 hover:bg-accent/20">
   <Link to="/u/$username" params={{username:me.username}} onClick={onOpen} aria-label="Profilimi aç" className="group">
    <span className="block w-full min-w-0 text-left">
     <span className="flex h-24 items-center justify-between gap-4"><UserAvatar person={me} className="ml-4 size-20 text-2xl ring-2 ring-background"/></span>
     <span className="mt-6 flex items-center gap-2"><span className="flex min-w-0 flex-1 items-center gap-1.5 text-2xl font-bold"><span className="truncate">{me.username}</span><UserBadges userId={me.id}/></span><ChevronRight className="size-5 shrink-0"/></span>
     <span className="mt-1 block truncate text-sm font-normal text-muted-foreground">@{me.username}</span>
    </span>
   </Link>
  </Button>
  <div className="px-5 pb-5">
   {xp.data!==undefined?<LevelBar xp={xp.data}/>:<p className="text-xs text-muted-foreground">{xp.isError?"Seviye yüklenemedi":"Seviye yükleniyor…"}</p>}
   <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
    <span><strong className="text-foreground">{page.data?.followers??"—"}</strong> takipçi</span>
    <span><strong className="text-foreground">{page.data?.following??"—"}</strong> takip</span>
    <span><strong className="text-foreground">{page.data?.posts??"—"}</strong> gönderi</span>
   </div>
  </div>
 </section>;
}
