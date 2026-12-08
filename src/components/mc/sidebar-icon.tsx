import profile from "@/assets/sidebar/profile.png.asset.json";
import level from "@/assets/sidebar/level.png.asset.json";
import frame from "@/assets/sidebar/frame.png.asset.json";
import theme from "@/assets/sidebar/theme.png.asset.json";
import wallet from "@/assets/sidebar/wallet.png.asset.json";
import people from "@/assets/sidebar/people.png.asset.json";
import chat from "@/assets/sidebar/chat.png.asset.json";
import game from "@/assets/sidebar/game.png.asset.json";
import globe from "@/assets/sidebar/globe.png.asset.json";
import settings from "@/assets/sidebar/settings.png.asset.json";
import feed from "@/assets/sidebar/feed.png.asset.json";

const icons = { profile, level, frame, theme, wallet, people, chat, game, globe, settings, feed };

export function SidebarIcon({ name }: { name: keyof typeof icons }) {
  return <img src={icons[name].url} alt="" aria-hidden="true" className="size-9 shrink-0 object-contain motion-safe:transition-transform motion-safe:group-hover:scale-110" />;
}