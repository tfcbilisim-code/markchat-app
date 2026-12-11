import { levelProgress } from "@/lib/levels";
import { cn } from "@/lib/utils";
export function levelTone(level:number){
 if(level>=20)return "text-nav-messages [&_progress]:accent-nav-messages";
 if(level>=10)return "text-nav-profile [&_progress]:accent-nav-profile";
 if(level>=5)return "text-success [&_progress]:accent-success";
 if(level>=3)return "text-nav-discover [&_progress]:accent-nav-discover";
 return "text-primary [&_progress]:accent-primary";
}
export function LevelBar({xp,className}:{xp:number;className?:string}){
 const p=levelProgress(xp);
 return <div className={cn("space-y-2",levelTone(p.level),className)}><div className="flex items-center justify-between gap-3 text-xs font-semibold"><span>Seviye {p.level}</span><span className="tabular-nums">{p.into} / {p.span} XP</span></div><progress value={p.percent} max={100} aria-label="Sonraki seviyeye ilerleme" className="block h-2.5 w-full overflow-hidden rounded-full"/></div>;
}
