import { useMutation, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { SidebarIcon } from "@/components/mc/sidebar-icon";
import { RouteError, RouteNotFound } from "@/components/mc/route-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { meQuery, ownLiveQuery, shareLiveStream, removeLiveStream } from "@/lib/data";
import { streamPublicUrl, streamShareSchema, type EmbeddedStream } from "@/lib/streaming";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/canli-yayin")({
  head: () => pageHead("Ortak Yayın", "YouTube, Twitch, Kick, Facebook ve TikTok yayın bağlantılarını MarkChat’te paylaş."),
  loader: async ({ context }) => { const me = await context.queryClient.ensureQueryData(meQuery); await context.queryClient.ensureQueryData(ownLiveQuery(me.id)); },
  errorComponent: RouteError, notFoundComponent: RouteNotFound,
  component: StreamingPage,
});
function StreamingPage() {
  const { data: me } = useSuspenseQuery(meQuery);
  const { data: current } = useSuspenseQuery(ownLiveQuery(me.id));
  const client = useQueryClient();
  const [title, setTitle] = useState(current?.title ?? "");
  const [link, setLink] = useState(current ? streamPublicUrl({ platform: current.platform as EmbeddedStream["platform"], target: current.target }) : "");
  const refresh = () => Promise.all([client.invalidateQueries({ queryKey: ["own-live", me.id] }), client.invalidateQueries({ queryKey: ["live-streams"] }), client.invalidateQueries({ queryKey: ["live-stream", me.id] })]);
  const save = useMutation({ mutationFn: async () => { const parsed = streamShareSchema.safeParse({ title, link }); if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Bağlantıyı kontrol et."); await shareLiveStream(me.id, parsed.data); }, onSuccess: async () => { await refresh(); toast.success("Yayın bağlantın MarkChat’te paylaşıldı."); }, onError: (e) => toast.error(e.message) });
  const remove = useMutation({ mutationFn: () => removeLiveStream(me.id), onSuccess: async () => { await refresh(); toast.success("Yayın MarkChat listesinden kaldırıldı."); }, onError: (e) => toast.error(e.message) });
  const busy = save.isPending || remove.isPending;
  return <div className="mx-auto max-w-2xl space-y-5">
    <header className="flex items-center gap-3"><SidebarIcon name="menu-multistream" className="size-12" /><div className="min-w-0"><h1 className="text-2xl font-bold">Ortak Yayın</h1><p className="text-sm text-muted-foreground">YouTube, Twitch, Kick, Facebook ve TikTok yayın bağlantını paylaş.</p></div></header>
    <section className="panel space-y-3 p-5"><h2 className="font-bold">Nasıl yayın paylaşırım?</h2><ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground"><li>Önce seçtiğin platformda yayını başlat. Bilgisayarda OBS gibi yayın programını kullanabilirsin.</li><li>YouTube veya Facebook’ta belirli yayının bağlantısını; Twitch veya Kick’te kanal bağlantını kopyala. TikTok için https://www.tiktok.com/@kullanici/live adresini kullan.</li><li>Aşağıya bağlantını ve başlığını yazıp paylaş. Ana ekranda yayın kartın görünür.</li><li>Yayın bitince MarkChat listesinden kaldır; asıl yayını platformda kapat.</li></ol><p className="text-sm text-muted-foreground">YouTube, Twitch, Kick ve Facebook izin verdiğinde MarkChat içinde izlenir. Facebook yayının herkese açık ve gömmeye izinli olmalı; kısa paylaşım bağlantısı yerine videos/… veya watch/?v=… içeren tam bağlantıyı kopyala. TikTok kartı yayını TikTok’ta açar; uygulama içi canlı oynatıcı sunulmaz.</p><p className="text-xs text-muted-foreground">Ortak Yayın, bağlantı paylaşımıdır; aynı anda birden fazla platformda veya burada kamera/ekran yayını başlatmaz. RTMP anahtarı istenmez. Yayın üstü yazıyı kullandığın yayın programında ayarla. LiveKit kullanılmaz; normal MarkChat kullanım maliyetleri devam eder.</p></section>
    <form className="panel space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="space-y-2"><Label htmlFor="stream-title">Yayın başlığı</Label><Input id="stream-title" value={title} maxLength={80} required disabled={busy} onChange={(e) => setTitle(e.target.value)} placeholder="Bu akşam ne oynuyorsun?" /></div>
      <div className="space-y-2"><Label htmlFor="stream-link">Yayın bağlantısı</Label><Input id="stream-link" value={link} required disabled={busy} onChange={(e) => setLink(e.target.value)} placeholder="https://kick.com/kanalin" /><p className="text-xs text-muted-foreground">YouTube · Twitch · Kick · Facebook · TikTok — yayın anahtarını değil, herkese açık bağlantını yapıştır.</p></div>
      <Button type="submit" disabled={busy}>{save.isPending ? "Paylaşılıyor…" : current ? "Bağlantıyı güncelle" : "Yayını MarkChat’te paylaş"}</Button>
    </form>
    {current ? <section className="panel space-y-3 p-5"><p className="font-semibold">Paylaşılan yayın: {current.title}</p><p className="text-xs text-muted-foreground">Duyuru en fazla 6 saat listelenir. Süreyi yenilemek için kaldırıp yeniden paylaş. Platformdaki canlı durum otomatik doğrulanmaz.</p><div className="flex flex-wrap gap-2"><Button asChild variant="secondary"><Link to="/yayin/$userId" params={{ userId: me.id }}>Yayını görüntüle</Link></Button><Button variant="outline" disabled={busy} onClick={() => remove.mutate()}>MarkChat listesinden kaldır</Button></div></section> : null}
  </div>;
}
