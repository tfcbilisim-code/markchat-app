import { Link } from "@tanstack/react-router";
import { ImagePlus, MonitorDot, Video } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ROOM_COPY, ROOM_GAMES } from "@/lib/game-rooms";

import { GameTile } from "./game-rooms";

const ACTION = "flex flex-col items-center gap-2 rounded-xl py-2 text-sm font-medium hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring";

/** The panel behind the + button: broadcast, record, post, or open a game room. */
export function CreateMenu({ open, onOpenChange, onPost }: { open: boolean; onOpenChange: (open: boolean) => void; onPost: () => void }) {
  const close = () => onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="bottom-24 top-auto w-[calc(100%-2rem)] max-w-md translate-y-0 gap-4 rounded-3xl border-border p-5 pt-10 sm:rounded-3xl lg:bottom-auto lg:top-[50%] lg:translate-y-[-50%]">
        <DialogTitle className="sr-only">Oluştur</DialogTitle>
        <div className="grid grid-cols-3 gap-2">
          <Link to="/canli-yayin" onClick={close} className={ACTION}><Video className="size-9 text-primary" aria-hidden="true" />Yayın</Link>
          <Link to="/ekran-kaydi" onClick={close} className={ACTION}><MonitorDot className="size-9 text-primary" aria-hidden="true" />Ekran Kaydı</Link>
          <button type="button" className={ACTION} onClick={() => { close(); onPost(); }}><ImagePlus className="size-9 text-primary" aria-hidden="true" />Gönderi</button>
        </div>
        <div className="border-t border-border" />
        <div className="grid grid-cols-3 gap-2">
          {ROOM_GAMES.map((game) => (
            <Link key={game} to="/oyun-odalari" search={{ oyun: game }} onClick={close} className={`${ACTION} font-bold`}>
              <GameTile game={game} className="w-full max-w-24" />
              {ROOM_COPY[game].label}
            </Link>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
