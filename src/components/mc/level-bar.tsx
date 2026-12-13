import { levelProgress, levelTier } from "@/lib/levels";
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

/** A badge drawn for the level: the shape colours follow the level's tier, the number is the level itself. */
export function LevelBadge({ level, className }: { level: number; className?: string }) {
  const tier = levelTier(level);
  const id = `lv-${tier.id}`;
  // Higher tiers gain points on the crest so each range reads differently at a glance.
  const points = tier.id === "rookie" ? 0 : tier.id === "bronze" ? 1 : tier.id === "silver" ? 2 : 3;
  return (
    <svg viewBox="0 0 40 44" role="img" aria-label={`Seviye ${level} · ${tier.name}`} className={cn("h-[1.6em] w-auto shrink-0", className)}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={tier.colors[0]} />
          <stop offset="0.5" stopColor={tier.colors[1]} />
          <stop offset="1" stopColor={tier.colors[2]} />
        </linearGradient>
      </defs>
      {points >= 3 ? <path d="M8 9 L11 1 L16 7 L20 0 L24 7 L29 1 L32 9 Z" fill={tier.colors[1]} /> : points === 2 ? <path d="M12 9 L15 2 L20 8 L25 2 L28 9 Z" fill={tier.colors[1]} /> : points === 1 ? <path d="M16 9 L20 2 L24 9 Z" fill={tier.colors[1]} /> : null}
      <path d="M20 6 L36 12 V26 C36 34 28 40 20 43 C12 40 4 34 4 26 V12 Z" fill={`url(#${id})`} stroke={tier.colors[2]} strokeWidth="1.5" />
      <path d="M20 9.5 L32.5 14.2 V26 C32.5 31.8 26.5 36.6 20 39.2 Z" fill="#fff" opacity="0.18" />
      <text x="20" y="29" textAnchor="middle" fontSize={level > 99 ? 12 : 15} fontWeight="800" fill="#1b1d28" style={{ fontFamily: "inherit" }}>{level}</text>
    </svg>
  );
}
