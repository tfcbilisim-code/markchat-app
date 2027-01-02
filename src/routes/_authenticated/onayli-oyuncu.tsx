import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useMe } from "@/components/mc/use-me";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/verified/onayli-oyuncu-maskot.webp";
import { applyForVerification, VERIFY_GOALS, verifyProgressQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onayli-oyuncu")({
  head: () => pageHead("Onaylı oyuncu ol!", "Şartları tamamla, isminin yanında turuncu doğrulama tikiyle onaylı oyuncu ol."),
  component: VerifiedPlayer,
});

const appliedKey = (id: string) => `mc-verify-applied:${id}`;

function VerifiedPlayer() {
  const me = useMe();
  const { data: progress, isPending, isError, refetch } = useQuery({ ...verifyProgressQuery(me.id, me.created_at), enabled: !me.is_guest });
  const [applied, setApplied] = useState(() => typeof window !== "undefined" && window.localStorage.getItem(appliedKey(me.id)) === "1");
  const apply = useMutation({
    mutationFn: () => applyForVerification(me.id, progress!),
    onSuccess: () => {
      window.localStorage.setItem(appliedKey(me.id), "1");
      setApplied(true);
      toast.success("Başvurun MarkChat ekibine gönderildi!");
    },
    onError: (e) => toast.error(e.message),
  });

  const rows = [
    { label: `${VERIFY_GOALS.followers} TAKİPÇİ OL`, value: progress?.followers ?? 0, goal: VERIFY_GOALS.followers },
    { label: "ODA POPÜLERLİĞİN MAKSİMUM 3K OLSUN", value: progress?.popularity ?? 0, goal: VERIFY_GOALS.popularity },
    { label: `${VERIFY_GOALS.activeDays} GÜN AKTİF OL`, value: progress?.activeDays ?? 0, goal: VERIFY_GOALS.activeDays },
  ];
  const eligible = !!progress && rows.every((r) => r.value >= r.goal);

  return (
    <div className="mx-auto max-w-2xl">
      <section className="-mx-4 -mt-5 bg-linear-to-b from-[#a83d0c] via-[#4a2418] to-transparent px-6 pb-8 pt-8 text-center lg:mx-0 lg:mt-0 lg:rounded-3xl">
        <div className="mx-auto grid max-w-md grid-cols-[1.2fr_1fr] items-center gap-4">
          <img src={mascot} alt="" className="w-full max-w-56 justify-self-center drop-shadow-[0_6px_14px_rgb(0_0_0/0.45)]" />
          <CheckBadge className="size-24 justify-self-center sm:size-28" />
        </div>
        <h1 className="mt-6 text-[1.7rem] font-black leading-tight text-white">Sen de Onaylı Oyuncu Ol!</h1>
        <p className="mx-auto mt-3 max-w-sm text-lg leading-snug text-white/90">İsminin yanında turuncu doğrulama tiki ile kendini onaylı oyuncu olmayı hak kazan!</p>
      </section>

      <div className="mt-2 space-y-4">
        {progress?.verified ? (
          <p role="status" className="panel flex items-center justify-center gap-2 p-5 font-bold text-primary"><BadgeCheck className="size-6" />Zaten onaylı oyuncusun!</p>
        ) : null}

        <ul className="panel divide-y divide-border" aria-label="Onaylı oyuncu şartları" aria-busy={isPending && !me.is_guest}>
          {rows.map((row) => {
            const done = row.value >= row.goal;
            const shown = Math.min(row.value, row.goal);
            return (
              <li key={row.label} className="space-y-2 p-4">
                <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                  <CheckCircle2 className={cn("size-5", done ? "text-primary" : "text-muted-foreground/50")} aria-hidden="true" />
                  <span className="text-sm font-bold tracking-wide">{row.label}</span>
                  <span className={cn("text-sm font-bold tabular-nums", done ? "text-primary" : "text-muted-foreground")}>({shown}/{row.goal})</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuemin={0} aria-valuemax={row.goal} aria-valuenow={shown} aria-label={row.label}>
                  <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(shown / row.goal) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>

        {me.is_guest ? (
          <p className="text-center text-sm text-muted-foreground">İlerlemeni görmek için giriş yap.</p>
        ) : isError ? (
          <p className="text-center text-sm text-muted-foreground">İlerleme yüklenemedi. <Button variant="link" className="h-auto p-0" onClick={() => refetch()}>Tekrar dene</Button></p>
        ) : progress?.verified ? null : applied ? (
          <p role="status" className="panel p-4 text-center text-sm font-semibold">Başvurun alındı, MarkChat ekibi inceleyecek. Sonucu mesajlarından takip edebilirsin.</p>
        ) : eligible ? (
          <Button size="lg" className="h-12 w-full rounded-full text-base font-bold" disabled={apply.isPending} onClick={() => apply.mutate()}>
            {apply.isPending ? <Loader2 className="animate-spin" /> : null}Başvur
          </Button>
        ) : (
          <p className="text-center text-sm text-muted-foreground">{isPending ? "İlerlemen yükleniyor…" : "Tüm şartları tamamladığında başvuru tuşu burada açılacak."}</p>
        )}
      </div>
    </div>
  );
}

/** Glossy red badge with a white tick, as in the design. */
function CheckBadge({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="vp-red" cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ff5a4a" />
          <stop offset="0.55" stopColor="#e31b12" />
          <stop offset="1" stopColor="#a50d08" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="52" r="44" fill="#000" opacity="0.25" />
      <circle cx="50" cy="50" r="44" fill="url(#vp-red)" />
      <ellipse cx="42" cy="24" rx="24" ry="10" fill="#fff" opacity="0.22" />
      <path d="M29 51 L44 65 L72 36" fill="none" stroke="#000" strokeOpacity="0.2" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 3)" />
      <path d="M29 51 L44 65 L72 36" fill="none" stroke="#fff" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
