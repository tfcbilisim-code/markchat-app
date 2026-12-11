import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import backdrop from "@/assets/home/minecraft-sunset.jpg.asset.json";
import { DECORATION_PRICE, decorationById } from "@/lib/decorations";
import { frameById } from "@/lib/frames";
import { petById } from "@/lib/pets";

const FRAME_ID = 21;
const PET_ID = 26;
const DECORATION_ID = 22;
const TILE = "flex aspect-square w-full items-center justify-center rounded-xl bg-background/60";

/** Home banner: the Minecraft frame, pet and profile decoration, one of each, on the Minecraft backdrop fading into the page. */
export function HomeShowcase() {
  const frame = frameById(FRAME_ID);
  const pet = petById(PET_ID);
  const decoration = decorationById(DECORATION_ID);
  if (!frame || !pet || !decoration) return null;
  return (
    <section aria-labelledby="vitrin-baslik" className="relative isolate -mx-4 -mt-5 overflow-hidden px-4 pb-6 pt-6 lg:mx-0 lg:mt-0 lg:rounded-2xl lg:px-6">
      <img src={backdrop.url} alt="" fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover" />
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-showcase" />
      <h2 id="vitrin-baslik" className="text-2xl font-bold">Minecraft koleksiyonu</h2>
      <p className="mt-1 text-sm text-foreground/85">Yeni çerçeve, pet ve profil dekorasyonu markette.</p>
      <ul className="mt-4 grid grid-cols-3 gap-3">
        <li className="min-w-0 text-center">
          <span className={TILE}><img src={frame.url} alt="" className="size-[92%] object-contain" /></span>
          <span className="mt-2 block truncate text-sm font-bold">{frame.name}</span>
          <span className="block text-xs text-foreground/80">Çerçeve · {frame.price} jeton</span>
        </li>
        <li className="min-w-0 text-center">
          <span className={TILE}><img src={pet.url} alt="" className="size-4/5 object-contain" /></span>
          <span className="mt-2 block truncate text-sm font-bold">{pet.name}</span>
          <span className="block text-xs text-foreground/80">Pet · 100 jeton</span>
        </li>
        <li className="min-w-0 text-center">
          <span className={TILE}><img src={decoration.url} alt="" className="size-4/5 object-contain" /></span>
          <span className="mt-2 block truncate text-sm font-bold">{decoration.name}</span>
          <span className="block text-xs text-foreground/80">Dekorasyon · {DECORATION_PRICE} jeton</span>
        </li>
      </ul>
      <Link to="/magaza" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
        Markete git <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </section>
  );
}
