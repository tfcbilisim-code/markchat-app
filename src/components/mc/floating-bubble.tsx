import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { EyeOff, MessageCircle } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { bubbleEnabled, DEFAULT_PLACE, readPlace, savePlace, setBubbleEnabled, snapBubble, subscribeBubble, type BubblePlace } from "@/lib/bubble";
import { conversationsQuery, unreadCountQuery } from "@/lib/data";

import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";

const SIZE = 56;
const DRAG_START = 6;

/** A draggable message bubble that rests on a side edge of every signed-in screen. */
export function FloatingBubble() {
  const me = useMe();
  const enabled = useSyncExternalStore(subscribeBubble, bubbleEnabled, () => false);
  const [place, setPlace] = useState<BubblePlace>(DEFAULT_PLACE);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [open, setOpen] = useState(false);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const draggedAt = useRef(0);
  const { data: unread = 0 } = useQuery({ ...unreadCountQuery(me.id), enabled });
  const { data: conversations } = useQuery({ ...conversationsQuery(me.id), enabled: enabled && open });

  useEffect(() => setPlace(readPlace()), []);

  if (!enabled) return null;

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY, moved: false };
  }
  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const from = start.current;
    if (!from) return;
    if (!from.moved && Math.hypot(event.clientX - from.x, event.clientY - from.y) < DRAG_START) return;
    from.moved = true;
    setOpen(false);
    setDrag({ x: event.clientX - SIZE / 2, y: event.clientY - SIZE / 2 });
  }
  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    const from = start.current;
    start.current = null;
    if (!from?.moved) return;
    const next = snapBubble(event.clientX, event.clientY, window.innerWidth, window.innerHeight);
    setPlace(next);
    savePlace(next);
    setDrag(null);
    draggedAt.current = Date.now();
  }

  const style = drag
    ? { left: drag.x, top: drag.y }
    : { top: `calc(${place.y * 100}% - ${SIZE / 2}px)`, ...(place.side === "left" ? { left: 8 } : { right: 8 }) };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <button
          type="button"
          aria-label={unread > 0 ? `Mesaj baloncuğu, ${unread} okunmamış mesaj` : "Mesaj baloncuğu"}
          aria-expanded={open}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { start.current = null; setDrag(null); }}
          onClick={() => {
            // The click that follows a drag must not open the panel.
            if (Date.now() - draggedAt.current > 400) setOpen((value) => !value);
          }}
          style={{ ...style, width: SIZE, height: SIZE }}
          className="fixed z-50 flex touch-none select-none items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow motion-safe:animate-[bubble-float_3s_ease-in-out_infinite]"
        >
          <MessageCircle className="size-7" aria-hidden="true" />
          {unread > 0 ? (
            <span aria-hidden="true" className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full border-2 border-background bg-destructive px-1 text-[11px] font-bold leading-4 text-destructive-foreground">
              {unread > 99 ? "99+" : unread}
            </span>
          ) : null}
        </button>
      </PopoverAnchor>
      <PopoverContent side={place.side === "left" ? "right" : "left"} align="center" className="w-72 p-0" onOpenAutoFocus={(event) => event.preventDefault()}>
        <h2 className="border-b border-border px-4 py-3 text-base font-bold">Mesajlar</h2>
        {conversations === undefined ? (
          <p className="px-4 py-5 text-sm text-muted-foreground">Yükleniyor…</p>
        ) : conversations.length === 0 ? (
          <p className="px-4 py-5 text-sm text-muted-foreground">Henüz mesajın yok.</p>
        ) : (
          <ul className="max-h-72 overflow-y-auto">
            {conversations.slice(0, 6).map(({ other, last, unread: count }) => (
              <li key={other.id}>
                <Link to="/mesajlar/$userId" params={{ userId: other.id }} onClick={() => setOpen(false)} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 hover:bg-secondary/60">
                  <UserAvatar person={other} className="size-9 text-xs" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{other.display_name || other.username}</span>
                    <span className="block truncate text-xs text-muted-foreground">{last.content || "Sticker"}</span>
                  </span>
                  {count > 0 ? <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{count > 99 ? "99+" : count}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-t border-border p-2">
          <Button asChild size="sm" className="font-bold"><Link to="/mesajlar" onClick={() => setOpen(false)}>Tüm mesajlar</Link></Button>
          <Button size="sm" variant="ghost" onClick={() => { setOpen(false); setBubbleEnabled(false); }}><EyeOff />Gizle</Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
