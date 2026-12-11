import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarIcon } from "./sidebar-icon";

const ITEMS=[
 {to:"/akis",label:"Akış",icon:"feed"},
 {to:"/takim",label:"Takım arkadaşı bul",icon:"game"},
 {to:"/hediyeler",label:"Seviye hediyeleri",icon:"gift"},
 {to:"/magaza",label:"Market",icon:"shop"},
 {to:"/kesfet",label:"Oyuncuları keşfet",icon:"people"},
 {to:"/topluluk",label:"Topluluklar",icon:"bottom-profile"},
 {to:"/mesajlar",label:"Mesajlar",icon:"bottom-chat"},
] as const;
export function SidebarMenu({unread,onOpen,onSignOut}:{unread:number;onOpen?:()=>void;onSignOut:()=>void}){
 return <nav aria-label="Yan panel menüsü" className="bg-sidebar px-4 pb-8 pt-3">
  <div className="space-y-1">{ITEMS.map(({to,label,icon})=><Button key={to} asChild variant="ghost" className="group h-14 w-full justify-start gap-3 rounded-none px-1 text-base font-normal hover:bg-sidebar-accent"><Link to={to} onClick={onOpen} activeProps={{className:"bg-sidebar-accent text-primary"}}><SidebarIcon name={icon} className="size-8"/><span className="min-w-0 flex-1 whitespace-normal">{label}</span>{to==="/mesajlar"&&unread>0?<span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{unread>99?"99+":unread}</span>:null}</Link></Button>)}</div>
  <div className="mt-4 space-y-1 border-t border-border pt-5">
   <Button asChild variant="ghost" className="h-16 w-full justify-start rounded-none px-1 text-left"><Link to="/ayarlar" onClick={onOpen}><span className="min-w-0 flex-1"><span className="block text-base font-normal">Profil ayarları</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Fotoğraf, arka plan ve hesap bilgileri</span></span><SidebarIcon name="settings" className="size-8"/></Link></Button>
   <div className="flex h-16 items-center justify-between gap-3 px-1"><span className="text-base">İçerik dili</span><span className="text-sm text-muted-foreground">Türkçe</span></div>
   <Button variant="ghost" className="h-14 w-full justify-start rounded-none px-1 text-base font-normal text-primary" onClick={onSignOut}><SidebarIcon name="logout" className="size-7"/>Çıkış yap</Button>
  </div>
  <p className="mt-5 border-t border-border pt-5 text-xs text-muted-foreground">MarkChat</p>
 </nav>;
}
