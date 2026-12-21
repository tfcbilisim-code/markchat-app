import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BadgeCheck, Ban, Clock, Lock, ShieldCheck, Trash2 } from "lucide-react";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { adminDeleteAccount, adminSetBan } from "@/lib/account.functions";
import { badgesQuery, banQuery, setVerified, type Profile } from "@/lib/data";
import { BAN_DURATIONS, banKind, moderationProblem } from "@/lib/moderation";

import { useMe } from "./use-me";

/** Whether the signed-in account holds the admin badge. */
export function useIsAdmin(): boolean {
  const me = useMe();
  const { data } = useQuery(badgesQuery);
  return data?.get(me.id)?.includes("admin") ?? false;
}

const message = (e: unknown) => (e instanceof Error && e.message ? e.message : "İşlem tamamlanamadı");

/** Admin-only controls on another player's profile: verified tick, suspension and account deletion. */
export function AdminActions({ profile }: { profile: Pick<Profile, "id" | "username" | "display_name"> }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const badges = useQuery(badgesQuery);
  const isAdmin = useIsAdmin();
  const targetBadges = badges.data?.get(profile.id) ?? [];
  const allowed = moderationProblem(isAdmin, targetBadges.includes("admin"), profile.id === me.id) === null;
  const ban = useQuery({ ...banQuery(profile.id), enabled: allowed });
  const setBan = useServerFn(adminSetBan);
  const removeAccount = useServerFn(adminDeleteAccount);
  const verified = targetBadges.includes("verified");
  const kind = banKind(ban.data, Date.now());
  const banned = kind !== null;
  const name = profile.username;

  const verify = useMutation({
    mutationFn: (next: boolean) => setVerified(profile.id, next),
    onSuccess: async (_, next) => {
      toast.success(next ? "Onay tiki verildi" : "Onay tiki geri alındı");
      await queryClient.invalidateQueries({ queryKey: ["badges"] });
    },
    onError: (e) => toast.error(message(e)),
  });
  const suspend = useMutation({
    mutationFn: (next: { banned: boolean; hours: number | null }) => setBan({ data: { userId: profile.id, ...next } }),
    onSuccess: async (_, next) => {
      toast.success(!next.banned ? "Ban kaldırıldı" : next.hours ? "Hesap geçici olarak banlandı" : "Hesap kalıcı olarak banlandı");
      await queryClient.invalidateQueries({ queryKey: ["ban"] });
    },
    onError: (e) => toast.error(message(e)),
  });
  const erase = useMutation({
    mutationFn: () => removeAccount({ data: { userId: profile.id } }),
    onSuccess: async () => {
      toast.success("Hesap silindi");
      await queryClient.invalidateQueries();
      await navigate({ to: "/akis", search: { tab: "all", game: "" }, replace: true });
    },
    onError: (e) => toast.error(message(e)),
  });

  if (!allowed) return null;
  const busy = verify.isPending || suspend.isPending || erase.isPending;

  return (
    <section aria-labelledby="yonetici-baslik" className="mx-4 mt-4 rounded-2xl border border-primary/40 bg-card p-4">
      <h2 id="yonetici-baslik" className="flex items-center gap-2 text-base font-bold"><ShieldCheck className="size-5 text-primary" /> Yönetici işlemleri</h2>
      {kind === "temp" && ban.data?.until ? <p className="mt-1 text-sm font-semibold text-destructive" data-testid="ban-status">Geçici banlı · bitiş: {new Date(ban.data.until).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}</p> : kind === "locked" ? <p className="mt-1 text-sm font-semibold text-destructive" data-testid="ban-status">Kalıcı banlı.</p> : null}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" className="min-w-0" disabled={busy} onClick={() => verify.mutate(!verified)}>
          <BadgeCheck /><span className="truncate">{verified ? "Onay tikini al" : "Onay tiki ver"}</span>
        </Button>
        {banned ? (
          <Button variant="secondary" className="min-w-0" disabled={busy} onClick={() => suspend.mutate({ banned: false, hours: null })}><Ban /><span className="truncate">Banı kaldır</span></Button>
        ) : (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="secondary" className="min-w-0" disabled={busy || ban.isPending}><Clock /><span className="truncate">Geçici ban</span></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {BAN_DURATIONS.map((d) => <DropdownMenuItem key={d.hours} onSelect={() => suspend.mutate({ banned: true, hours: d.hours })}>{d.label}</DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="secondary" className="min-w-0" disabled={busy || ban.isPending} onClick={() => suspend.mutate({ banned: true, hours: null })}><Lock /><span className="truncate">Kalıcı ban</span></Button>
          </>
        )}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="min-w-0" disabled={busy}><Trash2 /><span className="truncate">Hesabı sil</span></Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{name} hesabı kalıcı olarak silinsin mi?</AlertDialogTitle>
              <AlertDialogDescription>
                @{profile.username} hesabının profili, gönderileri, mesajları, jetonları ve kurduğu topluluklar silinir. Bu işlem geri alınamaz.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Vazgeç</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => erase.mutate()}>Hesabı sil</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </section>
  );
}
