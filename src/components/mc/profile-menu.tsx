import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Ban, Bell, BellOff, Heart, Link2, MessageCircle, MoreVertical } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { profilePageQuery, profileRelationQuery, setBlocked, setProfileAlert, updateProfile } from "@/lib/data";

import { useMe } from "./use-me";

const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** Blocks or unblocks a player and refreshes everything the block changes. */
export function useBlockToggle(targetId: string) {
  const me = useMe();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (on: boolean) => setBlocked(me.id, targetId, on),
    onSuccess: async (_, on) => {
      toast.success(on ? "Oyuncu engellendi" : "Engel kaldırıldı");
      await Promise.all(
        ["profile-relation", "profile", "posts", "me", "notifications", "players"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
    },
    onError: (e) => toast.error(message(e, "İşlem tamamlanamadı")),
  });
}

/** Three-dot menu on another player's profile: post alerts, best friend, message, copy link, block. */
export function ProfileMenu({ username }: { username: string }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const page = useQuery(profilePageQuery(me.id, username));
  const profile = page.data?.profile;
  const relation = useQuery({ ...profileRelationQuery(me.id, profile?.id ?? ""), enabled: Boolean(profile) });
  const block = useBlockToggle(profile?.id ?? "");
  const alerts = useMutation({
    mutationFn: (on: boolean) => setProfileAlert(me.id, profile?.id ?? "", on),
    onSuccess: async (_, on) => {
      toast.success(on ? "Yeni gönderilerinde bildirim alacaksın" : "Bildirimler kapatıldı");
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["profile-relation"] }), queryClient.invalidateQueries({ queryKey: ["notifications"] })]);
    },
    onError: (e) => toast.error(message(e, "Bildirim ayarı kaydedilemedi")),
  });
  const bestFriend = useMutation({
    mutationFn: (id: string | null) => updateProfile(me.id, { best_friend_id: id }),
    onSuccess: async (_, id) => {
      toast.success(id ? "En iyi arkadaşın olarak eklendi" : "En iyi arkadaşlıktan çıkarıldı");
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["me"] }), queryClient.invalidateQueries({ queryKey: ["profile"] })]);
    },
    onError: (e) => toast.error(message(e, "En iyi arkadaş kaydedilemedi")),
  });

  if (!profile || profile.id === me.id || !relation.data) return <span className="size-11" />;
  const { blocked, alerts: alertsOn } = relation.data;
  const isBestFriend = me.best_friend_id === profile.id;
  const name = profile.display_name || profile.username;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href.split("?")[0] ?? window.location.href);
      toast.success("Profil bağlantısı kopyalandı");
    } catch {
      toast.error("Bağlantı kopyalanamadı");
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Profil seçenekleri" className="size-11 [&_svg]:size-6"><MoreVertical /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          {blocked ? null : (
            <>
              <DropdownMenuItem disabled={alerts.isPending} onSelect={() => alerts.mutate(!alertsOn)}>
                {alertsOn ? <BellOff /> : <Bell />}{alertsOn ? "Bildirimleri kapat" : "Bildirimleri aç"}
              </DropdownMenuItem>
              <DropdownMenuItem disabled={bestFriend.isPending} onSelect={() => bestFriend.mutate(isBestFriend ? null : profile.id)}>
                <Heart className={isBestFriend ? "fill-current text-primary" : undefined} />{isBestFriend ? "En iyi arkadaşlıktan çıkar" : "En iyi arkadaş yap"}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/mesajlar/$userId" params={{ userId: profile.id }}><MessageCircle />Mesaj gönder</Link>
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem onSelect={() => void copyLink()}><Link2 />Profil bağlantısını kopyala</DropdownMenuItem>
          <DropdownMenuSeparator />
          {blocked ? (
            <DropdownMenuItem disabled={block.isPending} onSelect={() => block.mutate(false)}><Ban />Engeli kaldır</DropdownMenuItem>
          ) : (
            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setConfirming(true)}><Ban />Profili engelle</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{name} engellensin mi?</AlertDialogTitle>
            <AlertDialogDescription>
              Birbirinizi takip edemez, mesaj gönderemez ve arayamazsınız; gönderilerini ve yorumlarını görmezsin. Mevcut takipler kaldırılır. Engeli istediğin zaman kaldırabilirsin.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Vazgeç</AlertDialogCancel>
            <AlertDialogAction onClick={() => block.mutate(true)}>Engelle</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
