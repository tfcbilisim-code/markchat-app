import { Link } from "@tanstack/react-router";
import { Clapperboard, Gamepad2, Newspaper, Swords, Target, Video } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ROOM_COPY, ROOM_GAMES } from "@/lib/game-rooms";

import { GameTile } from "./game-rooms";

const ACTION = "flex min-w-0 flex-col items-center gap-2 rounded-xl py-2 text-xs font-medium hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring";
const ICON = "size-9 text-foreground";

/** The panel behind the + button: games, editor, post, feed video, tournament, team match, then the room games. */
export function CreateMenu({ open, onOpenChange, onPost, onVideo }: { open: boolean; onOpenChange: (open: boolean) => void; onPost: () => void; onVideo: () => void }) {
  const close = () => onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="bottom-24 top-auto w-[calc(100%-2rem)] max-w-md translate-y-0 gap-4 rounded-3xl border-border p-5 pt-10 sm:rounded-3xl lg:bottom-auto lg:top-[50%] lg:translate-y-[-50%]">
        <DialogTitle className="sr-only">Oluştur</DialogTitle>
        <div className="grid grid-cols-3 gap-1">
          <Link to="/oyunlar" search={{ oyun: "tumu", sekme: "odalar" }} onClick={close} className={ACTION}><Gamepad2 className={ICON} aria-hidden="true" />Oyunlar</Link>
          <Link to="/editor" onClick={close} className={ACTION}><Clapperboard className={ICON} aria-hidden="true" />Editör</Link>
          <button type="button" className={ACTION} onClick={() => { close(); onPost(); }}><Newspaper className={ICON} aria-hidden="true" />Gönderi</button>
          <button type="button" className={ACTION} onClick={() => { close(); onVideo(); }}><Video className={ICON} aria-hidden="true" />Akış Videosu</button>
          <Link to="/turnuvalar" onClick={close} className={ACTION}><Swords className={ICON} aria-hidden="true" />Turnuva</Link>
          <Link to="/takim" search={{ game: "" }} onClick={close} className={ACTION}><Target className={ICON} aria-hidden="true" />Eşleşme</Link>
        </div>
        <div className="border-t border-border" />
        <div className="grid grid-cols-5 gap-1">
          {ROOM_GAMES.map((game) => (
            <Link key={game} to="/oyun-odalari" search={{ oyun: game }} onClick={close} aria-label={`${ROOM_COPY[game].label} odası aç`} className={ACTION}>
              <GameTile game={game} className="w-full max-w-14" />
              <span className="line-clamp-2 w-full text-center text-[11px] font-bold leading-tight">{ROOM_COPY[game].label}</span>
            </Link>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
