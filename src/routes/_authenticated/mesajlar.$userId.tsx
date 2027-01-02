import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCheck, Send, Palette, Smile, ImagePlus, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { EmptyState, ListSkeleton, LoadError } from "@/components/mc/empty-state";
import { useMe } from "@/components/mc/use-me";
import { UserAvatar } from "@/components/mc/user-avatar";
import { z } from "zod";
import { AudioCall } from "@/components/mc/audio-call";
import { BubbleBox } from "@/components/mc/chat-bubble";
import { MessageReactions } from "@/components/mc/message-reactions";
import { ProfilePet } from "@/components/mc/profile-pet";
import { StickerPicker } from "@/components/mc/sticker-picker";
import { messagePreview, packStickerContent, packStickerFromContent } from "@/lib/sticker-packs";
import { MediaImage, useMediaUrl } from "@/components/mc/user-avatar";
import { Button } from "@/components/ui/button";
import { markThreadRead, profileByIdQuery, sendMessage, sendPhotoMessage, threadQuery, chatPreferenceQuery, saveChatPreference, uploadImage } from "@/lib/data";
import { clockTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/mesajlar/$userId")({
  validateSearch: z.object({ ara: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Sohbet — MarkChat" },
      { name: "description", content: "Birebir sohbet." },
      { property: "og:title", content: "Sohbet — MarkChat" },
      { property: "og:description", content: "Birebir sohbet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ThreadPage,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ThreadPage() {
  const me = useMe();
  const { userId } = Route.useParams();
  const { ara } = Route.useSearch();
  const navigate = Route.useNavigate();
  const valid = UUID.test(userId) && userId !== me.id;
  const queryClient = useQueryClient();
  const other = useQuery({ ...profileByIdQuery(userId), enabled: valid });
  const thread = useQuery({ ...threadQuery(me.id, userId), enabled: valid });
  const [text, setText] = useState("");
  const [stickers, setStickers] = useState(false);
  const [backgrounds, setBackgrounds] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const preferences = useQuery({...chatPreferenceQuery(me.id,userId),enabled:valid});
  const backgroundUrl=useMediaUrl(preferences.data?.image_path);
  const backgroundClasses:Record<string,string>={plain:"bg-background",orange:"bg-primary/10",forest:"bg-success/10",ocean:"bg-nav-discover/10"};
  const customize=useMutation({mutationFn:async(input:{background:string;file?:File})=>{const path=input.file?await uploadImage(me.id,input.file):null;await saveChatPreference(me.id,userId,input.background,path);},onSuccess:()=>queryClient.invalidateQueries({queryKey:["chat-preference"]}),onError:(e)=>toast.error(e.message)});

  const bottom = useRef<HTMLDivElement>(null);
  const messageCount = thread.data?.length ?? 0;
  const lastIncomingUnread = thread.data?.some((m) => m.recipient_id === me.id && !m.read_at) ?? false;

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messageCount]);

  useEffect(() => {
    if (!lastIncomingUnread) return;
    void markThreadRead(me.id, userId).then(() =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["unread"] }),
        queryClient.invalidateQueries({ queryKey: ["conversations"] }),
      ]),
    );
  }, [lastIncomingUnread, me.id, userId, queryClient]);

  const send = useMutation({
    mutationFn: (input: {content:string;stickerId?:number}) => sendMessage(me.id, userId, input.content,input.stickerId),
    onSuccess: () => {
      setText("");
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["thread", me.id, userId] }),
        queryClient.invalidateQueries({ queryKey: ["conversations"] }),
      ]);
    },
    onError: () => toast.error("Mesaj gönderilemedi"),
  });
  const photoInput = useRef<HTMLInputElement>(null);
  const sendPhoto = useMutation({
    mutationFn: (file: File) => sendPhotoMessage(me.id, userId, file),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["thread", me.id, userId] }),
        queryClient.invalidateQueries({ queryKey: ["conversations"] }),
      ]),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Fotoğraf gönderilemedi"),
  });
  const trimmed = text.trim();

  if (!valid || (other.isSuccess && !other.data)) {
    return (
      <div className="mx-auto max-w-2xl p-4">
        <EmptyState icon={Send} title="Sohbet bulunamadı" text="Bu oyuncu artık burada değil ya da bağlantı hatalı.">
          <Link to="/mesajlar" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
            Mesajlara dön
          </Link>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-background pb-[env(safe-area-inset-bottom)]">
      <header className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-3 border-b border-border px-3 py-3">
        <Button asChild variant="ghost" size="icon" className="rounded-full">
          <Link to="/mesajlar" aria-label="Mesajlara dön">
            <ArrowLeft />
          </Link>
        </Button>
        {other.data ? (
          <>
            <UserAvatar person={other.data} />
            <Link to="/u/$username" params={{ username: other.data.username }} className="min-w-0 hover:text-primary">
              <h1 className="truncate font-sans text-base font-bold">{other.data.username}</h1>
              <p className="truncate text-xs text-muted-foreground">@{other.data.username}</p>
            </Link>
          </>
        ) : (
          <div className="col-span-2 h-10 animate-pulse rounded-lg bg-muted" />
        )}
      </header>

      <AudioCall meId={me.id} otherId={userId} autoStart={valid && ara === "1"} onAutoStarted={() => void navigate({ to: ".", search: {}, replace: true })}/>
      <div className="flex items-center gap-1 border-b border-border px-3 py-1">
        <Button variant="ghost" size="icon" title="Sohbet arka planı" aria-label="Sohbet arka planı" onClick={()=>setBackgrounds(!backgrounds)}><Palette/></Button>
        <Button variant="ghost" size="icon" title="Stickerlar" aria-label="Stickerlar" onClick={()=>setStickers(!stickers)}><Smile/></Button>
      </div>
      {backgrounds?<div className="flex flex-wrap gap-2 border-b border-border p-3">{[{id:"plain",label:"Düz"},{id:"orange",label:"Turuncu"},{id:"forest",label:"Orman"},{id:"ocean",label:"Okyanus"}].map(item=><Button key={item.id} variant="secondary" size="sm" disabled={customize.isPending} onClick={()=>customize.mutate({background:item.id})}>{item.label}</Button>)}<Button size="sm" variant="ghost" onClick={()=>fileInput.current?.click()}><ImagePlus/>Fotoğraf</Button><input ref={fileInput} className="sr-only" type="file" accept="image/*" aria-label="Sohbet fotoğrafı" onChange={e=>{const file=e.target.files?.[0];if(file)customize.mutate({background:"plain",file});e.target.value="";}}/></div>:null}
      {stickers?<StickerPicker disabled={send.isPending} onPack={(sticker)=>{send.mutate({content:packStickerContent(sticker)});setStickers(false);}} onPet={(id,name)=>{send.mutate({content:`Sticker: ${name}`,stickerId:id});setStickers(false);}}/>:null}
      <div className={cn("relative isolate flex-1 space-y-2 overflow-y-auto px-3 py-4",backgroundClasses[preferences.data?.background??"plain"])} aria-live="polite">
        {backgroundUrl?<img src={backgroundUrl} alt="" className="pointer-events-none absolute inset-0 -z-10 size-full object-cover opacity-25"/>:null}
        {thread.isPending ? (
          <ListSkeleton rows={1} />
        ) : thread.isError ? (
          <LoadError onRetry={() => void thread.refetch()} />
        ) : thread.data.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Henüz mesaj yok. İlk mesajı göndererek sohbeti başlat.
          </p>
        ) : (
          thread.data.map((m) => {
            const mine = m.sender_id === me.id;
            return (
              <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div className="max-w-[80%]">
                <BubbleBox bubbleId={mine ? me.chat_bubble : other.data?.chat_bubble} className={mine ? "rounded-br-sm" : "rounded-bl-sm"}>
                  {m.image_path?<MediaImage path={m.image_path} alt="Gönderilen fotoğraf" className="-mx-1.5 max-h-80 w-56 max-w-[calc(100%+0.75rem)] rounded-xl object-cover"/>:m.sticker_id?<ProfilePet id={m.sticker_id} className="size-24"/>:packStickerFromContent(m.content)?<img src={packStickerFromContent(m.content)?.url} alt={packStickerFromContent(m.content)?.name} className="size-28 object-contain"/>:<p className="whitespace-pre-wrap break-words">{messagePreview(m.content)}</p>}
                  <p
                    className={cn(
                      "mt-1 flex items-center justify-end gap-1 text-[10px] opacity-60",
                    )}
                  >
                    <time dateTime={m.created_at}>{clockTime(m.created_at)}</time>
                    {mine && m.read_at ? <CheckCheck className="size-3" aria-label="Okundu" /> : null}
                  </p>
                </BubbleBox>
                <MessageReactions scope="dm" messageId={m.id} rows={m.message_reactions} refreshKey={["thread", me.id, userId]} className={mine ? "justify-end" : ""} />
                </div>
              </div>
            );
          })
        )}
        <div ref={bottom} />
      </div>

      <form
        className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-t border-border p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (trimmed && !send.isPending) send.mutate({content:trimmed});
        }}
      >
        <input ref={photoInput} type="file" accept="image/*" className="sr-only" aria-label="Fotoğraf seç" onChange={(e) => { const file = e.target.files?.[0]; if (file) sendPhoto.mutate(file); e.target.value = ""; }} />
        <Button type="button" variant="ghost" size="icon" disabled={sendPhoto.isPending} aria-label="Fotoğraf gönder" className="size-11 rounded-full" onClick={() => photoInput.current?.click()}>
          {sendPhoto.isPending ? <Loader2 className="animate-spin" /> : <ImagePlus />}
        </Button>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          placeholder="Mesaj yaz…"
          aria-label="Mesaj yaz"
          className="h-11 w-full rounded-full border border-input bg-secondary px-4 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!trimmed || send.isPending}
          aria-label="Mesajı gönder"
          className="size-11 rounded-full bg-primary shadow-glow"
        >
          <Send />
        </Button>
      </form>
    </div>
  );
}
