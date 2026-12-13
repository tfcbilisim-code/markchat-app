import { invalidateActivityRewards } from "@/lib/activity-rewards";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Clock, Gamepad2, Loader2, MessageCircle, Mic, MicOff, Monitor, Plus, Trash2, Trophy, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createLfg, deleteLfg, setLfgOpen, type LfgView } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { PLATFORMS, PLAY_TIMES, SKILL_LEVELS } from "@/lib/games";
import { parseSlots } from "@/lib/lfg";
import { cn } from "@/lib/utils";

import { GameSelect } from "./game-picker";
import { useMe } from "./use-me";
import { UserAvatar } from "./user-avatar";

function Fact({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">
      <Icon className="size-3.5 text-primary" />
      {children}
    </span>
  );
}

export function LfgCard({ listing }: { listing: LfgView }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ["lfg"] }), invalidateActivityRewards(queryClient)]);
  const toggle = useMutation({
    mutationFn: (open: boolean) => setLfgOpen(listing.id, open),
    onSuccess: refresh,
    onError: () => toast.error("İlan güncellenemedi"),
  });
  const remove = useMutation({
    mutationFn: () => deleteLfg(listing.id),
    onSuccess: () => {
      toast.success("İlan silindi");
      return refresh();
    },
    onError: () => toast.error("İlan silinemedi"),
  });
  const isMine = listing.author.id === me.id;

  return (
    <article className={cn("panel relative overflow-hidden p-4 sm:p-5", !listing.is_open && "opacity-70")}>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-ember-gradient" />
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ember-gradient px-2.5 py-1 text-xs font-bold text-primary-foreground">
          <Gamepad2 className="size-3.5" /> {listing.game}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
            listing.is_open ? "border-success/50 text-success" : "border-border text-muted-foreground",
          )}
        >
          <span className={cn("size-1.5 rounded-full", listing.is_open ? "bg-success animate-ember" : "bg-muted-foreground")} />
          {listing.is_open ? "Açık" : "Kapandı"}
        </span>
        <time dateTime={listing.created_at} className="ml-auto text-xs text-muted-foreground">
          {timeAgo(listing.created_at)}
        </time>
      </div>

      <h3 className="mt-3 break-words text-lg font-bold leading-snug">{listing.title}</h3>
      {listing.description ? (
        <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-muted-foreground">{listing.description}</p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Fact icon={Users}>{listing.slots} kişi aranıyor</Fact>
        {listing.skill_level ? <Fact icon={Trophy}>{listing.skill_level}</Fact> : null}
        {listing.platform ? <Fact icon={Monitor}>{listing.platform}</Fact> : null}
        {listing.play_time ? <Fact icon={Clock}>{listing.play_time}</Fact> : null}
        <Fact icon={listing.mic_required ? Mic : MicOff}>
          {listing.mic_required ? "Mikrofon şart" : "Mikrofon şart değil"}
        </Fact>
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-border pt-3">
        <Link
          to="/u/$username"
          params={{ username: listing.author.username }}
          className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 hover:text-primary"
        >
          <UserAvatar person={listing.author} className="size-9 text-xs" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">
              {listing.author.display_name || listing.author.username}
            </span>
            <span className="block truncate text-xs text-muted-foreground">@{listing.author.username}</span>
          </span>
        </Link>
        {isMine ? (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="rounded-full"
              disabled={toggle.isPending}
              onClick={() => toggle.mutate(!listing.is_open)}
            >
              {listing.is_open ? "Kapat" : "Yeniden aç"}
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="rounded-full text-muted-foreground hover:text-destructive"
              aria-label="İlanı sil"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              <Trash2 />
            </Button>
          </div>
        ) : (
          <Button asChild size="sm" className="rounded-full font-semibold">
            <Link to="/mesajlar/$userId" params={{ userId: listing.author.id }}>
              <MessageCircle /> Mesaj at
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}

const NONE = "__none";

function OptionSelect({
  id,
  value,
  onChange,
  options,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? "" : v)}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>Fark etmez</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function LfgCreateDialog() {
  const me = useMe();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [game, setGame] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [skill, setSkill] = useState("");
  const [platform, setPlatform] = useState("");
  const [playTime, setPlayTime] = useState("");
  const [slots, setSlots] = useState("1");
  const [mic, setMic] = useState(false);

  const create = useMutation({
    mutationFn: () =>
      createLfg(me.id, {
        game,
        title: title.trim(),
        description: description.trim(),
        skill_level: skill || null,
        platform: platform || null,
        play_time: playTime || null,
        slots: parseSlots(slots) ?? 1,
        mic_required: mic,
      }),
    onSuccess: () => {
      toast.success("İlanın yayında");
      setOpen(false);
      setTitle("");
      setDescription("");
      return Promise.all([queryClient.invalidateQueries({ queryKey: ["lfg"] }), invalidateActivityRewards(queryClient)]);
    },
    onError: () => toast.error("İlan yayınlanamadı"),
  });
  const valid = game !== "" && title.trim().length >= 3 && parseSlots(slots) !== null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-full bg-primary font-bold shadow-glow">
          <Plus /> İlan ver
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Takım arkadaşı ara</DialogTitle>
          <DialogDescription>Ne aradığını yaz, uygun oyuncular sana mesaj atsın.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid && !create.isPending) create.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="lfg-game">Oyun</Label>
            <GameSelect id="lfg-game" value={game} onChange={setGame} allowNone={false} className="w-full rounded-md" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lfg-title">Başlık</Label>
            <Input
              id="lfg-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              placeholder="Örn. Dereceli için 2 kişi arıyoruz"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lfg-desc">Açıklama</Label>
            <Textarea
              id="lfg-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Oyun tarzın, beklentilerin, hangi rolleri aradığın…"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="lfg-skill">Seviye</Label>
              <OptionSelect id="lfg-skill" value={skill} onChange={setSkill} options={SKILL_LEVELS} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lfg-platform">Platform</Label>
              <OptionSelect id="lfg-platform" value={platform} onChange={setPlatform} options={PLATFORMS} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lfg-time">Oyun saati</Label>
              <OptionSelect id="lfg-time" value={playTime} onChange={setPlayTime} options={PLAY_TIMES} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lfg-slots">Aranan kişi</Label>
              <Input
                id="lfg-slots"
                type="text"
                inputMode="numeric"
                maxLength={3}
                value={slots}
                onChange={(e) => setSlots(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/50 px-3 py-2.5">
            <Label htmlFor="lfg-mic" className="flex items-center gap-2">
              <Mic className="size-4 text-primary" /> Mikrofon şart
            </Label>
            <Switch id="lfg-mic" checked={mic} onCheckedChange={setMic} />
          </div>
          <Button type="submit" disabled={!valid || create.isPending} className="w-full rounded-full bg-primary font-bold">
            {create.isPending ? <Loader2 className="animate-spin" /> : null}
            İlanı yayınla
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
