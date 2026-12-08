import { Gamepad2 } from "lucide-react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GAMES } from "@/lib/games";
import { cn } from "@/lib/utils";

const NONE = "__none";

export function GameSelect({
  value,
  onChange,
  placeholder = "Oyun seç",
  allowNone = true,
  className,
  id,
}: {
  value: string;
  onChange: (game: string) => void;
  placeholder?: string;
  allowNone?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <Select value={value || (allowNone ? NONE : "")} onValueChange={(v) => onChange(v === NONE ? "" : v)}>
      <SelectTrigger id={id} aria-label={placeholder} className={cn("h-9 gap-2 rounded-full bg-secondary", className)}>
        <Gamepad2 className="size-4 text-primary" />
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowNone ? <SelectItem value={NONE}>{placeholder}</SelectItem> : null}
        {GAMES.map((g) => (
          <SelectItem key={g} value={g}>
            {g}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Horizontal, scrollable game filter. `render` lets each route build its own typed link. */
export function GameChips({
  active,
  render,
}: {
  active: string;
  render: (game: string, className: string, label: string) => React.ReactNode;
}) {
  const chip = (selected: boolean) =>
    cn(
      "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
      selected
        ? "border-transparent bg-ember-gradient text-primary-foreground shadow-glow"
        : "border-border bg-secondary/60 text-muted-foreground hover:border-primary/60 hover:text-foreground",
    );
  return (
    <nav
      aria-label="Oyuna göre filtrele"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0"
    >
      {render("", chip(active === ""), "Tümü")}
      {GAMES.map((g) => render(g, chip(active === g), g))}
    </nav>
  );
}
