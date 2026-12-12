import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { STREAM_PLATFORMS, streamEmbedUrl, streamPublicUrl, type EmbeddedStream } from "@/lib/streaming";

export function EmbeddedPlayer({ stream }: { stream: EmbeddedStream }) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [src, setSrc] = useState("");
  useEffect(() => {
    setSrc("");
    const node = container.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(node);
    return () => observer.disconnect();
  }, [stream.platform, stream.target]);
  const small = stream.platform === "twitch" && width > 0 && width < 400;
  const externalOnly = stream.platform === "tiktok";
  const platform = STREAM_PLATFORMS[stream.platform];
  function play() {
    const parents = [window.location.hostname];
    for (const origin of Array.from(window.location.ancestorOrigins ?? [])) {
      try { parents.push(new URL(origin).hostname); } catch { /* Ignore invalid ancestor. */ }
    }
    setSrc(streamEmbedUrl(stream, parents));
  }
  return <div ref={container} className="min-w-0 w-full space-y-3">
    <div className={`flex w-full min-w-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-secondary ${stream.platform === "twitch" ? "h-[300px]" : "min-h-[200px] aspect-video"}`}>
      {src && !small && !externalOnly ? <iframe title="Canlı yayın oynatıcısı" src={src} className="h-full min-h-[200px] w-full self-stretch" style={stream.platform === "twitch" ? { minHeight: 300 } : undefined} allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen /> : <div className="space-y-3 p-5 text-center">
        <p className="text-sm text-muted-foreground">{externalOnly ? "TikTok canlı yayınları için desteklenen uygulama içi oynatıcı bulunmuyor. Yayın kartın MarkChat’te görünür; izlemek için TikTok’ta aç." : small ? "Twitch oynatıcısı en az 400 piksel genişlik ister. Telefonu yatay çevir veya Twitch’te aç." : `İzlemek için oynatıcıyı yükle. ${platform} ile bağlantı kurulacak ve platformun gizlilik kuralları geçerli olacak.`}</p>
        {!small && !externalOnly ? <Button onClick={play}>Oynatıcıyı yükle</Button> : null}
      </div>}
    </div>
    <a href={streamPublicUrl(stream)} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-semibold text-primary underline">{platform}{stream.platform === "youtube" ? "’da" : stream.platform === "facebook" || stream.platform === "tiktok" ? "’ta" : "’te"} aç</a>
    <p className="text-xs text-muted-foreground">Yayının canlı olup olmadığını platformun oynatıcısı gösterir. Yayıncı gömmeyi kapattıysa veya platform izin vermiyorsa yukarıdaki bağlantıyı kullan.</p>
  </div>;
}
