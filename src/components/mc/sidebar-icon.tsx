import { cn } from "@/lib/utils";
import i0 from "@/assets/navigation/chat.png.asset.json";
import i1 from "@/assets/navigation/wallet.png.asset.json";
import i2 from "@/assets/navigation/gift.png.asset.json";
import i3 from "@/assets/navigation/blocked.png.asset.json";
import i4 from "@/assets/navigation/profile.png.asset.json";
import i5 from "@/assets/navigation/level.png.asset.json";
import i6 from "@/assets/navigation/notifications.png.asset.json";
import i7 from "@/assets/navigation/crown.png.asset.json";
import i8 from "@/assets/navigation/theme.png.asset.json";
import i9 from "@/assets/navigation/people.png.asset.json";
import i10 from "@/assets/navigation/hidden.png.asset.json";
import i11 from "@/assets/navigation/calendar.png.asset.json";
import i12 from "@/assets/navigation/game.png.asset.json";
import i13 from "@/assets/navigation/minecraft.png.asset.json";
import i14 from "@/assets/navigation/frame.png.asset.json";
import i15 from "@/assets/navigation/pet.png.asset.json";
import i16 from "@/assets/navigation/help.png.asset.json";
import i17 from "@/assets/navigation/feed.png.asset.json";
import i18 from "@/assets/navigation/logout.png.asset.json";
import i19 from "@/assets/navigation/settings.png.asset.json";
import i20 from "@/assets/navigation/jeton.png.asset.json";
import i21 from "@/assets/navigation/plus.png.asset.json";
import i22 from "@/assets/navigation/shop.png.asset.json";
import i23 from "@/assets/navigation/bottom-chat.png.asset.json";
import i24 from "@/assets/navigation/bottom-team.png.asset.json";
import i25 from "@/assets/navigation/bottom-feed.png.asset.json";
import i26 from "@/assets/navigation/bottom-discover.png.asset.json";
import i27 from "@/assets/navigation/bottom-profile.png.asset.json";
import m0 from "@/assets/navigation/v8/stats.png.asset.json";
import m1 from "@/assets/navigation/v8/tournament.png.asset.json";
import m2 from "@/assets/navigation/v8/nft.png.asset.json";
import m3 from "@/assets/navigation/v8/trophy.png.asset.json";
import m4 from "@/assets/navigation/v8/scoreboard.png.asset.json";
import m5 from "@/assets/navigation/v8/gamepad.png.asset.json";
import m6 from "@/assets/navigation/v8/community.png.asset.json";
import m7 from "@/assets/navigation/menu-invite.png.asset.json";
import dailyGiftIcon from "@/assets/navigation/daily-gift-calendar.png.asset.json";
import m8 from "@/assets/navigation/v8/coupon.png.asset.json";
import m9 from "@/assets/navigation/v8/minecraft.png.asset.json";
import m10 from "@/assets/navigation/v7/blocked.png.asset.json";
import m12 from "@/assets/navigation/v8/room.png.asset.json";
import m11 from "@/assets/navigation/v7/apk.png.asset.json";
import verifiedLogo from "@/assets/verified/onayli-oyuncu-logo.webp";
import activityStatusIcon from "@/assets/navigation/activity-status.webp";

const icons = {
  "menu-room": m12,
  "menu-gift": dailyGiftIcon,
  "menu-activity": { url: activityStatusIcon },
  "menu-verified": { url: verifiedLogo },
  "menu-minecraft": m9,
  "menu-blocked": m10,
  "menu-apk": m11,
  "menu-stats": m0,
  "menu-tournament": m1,
  "menu-nft": m2,
  "menu-trophy": m3,
  "menu-scoreboard": m4,
  "menu-gamepad": m5,
  "menu-community": m6,
  "menu-invite": m7,
  "menu-coupon": m8,
  "chat": i0,
  "wallet": i1,
  "gift": i2,
  "blocked": i3,
  "profile": i4,
  "level": i5,
  "notifications": i6,
  "crown": i7,
  "theme": i8,
  "people": i9,
  "hidden": i10,
  "calendar": i11,
  "game": i12,
  "minecraft": i13,
  "frame": i14,
  "pet": i15,
  "help": i16,
  "feed": i17,
  "logout": i18,
  "settings": i19,
  "coin": i20,
  "plus": i21,
  "shop": i22,
  "bottom-chat": i23,
  "bottom-team": i24,
  "bottom-feed": i25,
  "bottom-discover": i26,
  "bottom-profile": i27,
  globe: i9,
};

export function SidebarIcon({ name, className }: { name: keyof typeof icons; className?: string }) {
  return <img src={icons[name].url} alt="" aria-hidden="true" className={cn("size-9 shrink-0 object-contain motion-safe:transition-transform motion-safe:group-hover:scale-110", className)} />;
}
