import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Mic, MicOff, PhoneOff, UserMinus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  communitySpeakersQuery, joinCommunityVoice, joinRoomVoice, keepCommunitySeat, keepRoomSeat, leaveCommunityVoice, leaveRoomVoice, removeCommunitySpeaker, removeRoomSpeaker,
  roomSpeakersQuery, sendCommunitySignal, sendRoomSignal, takeCommunitySignals, takeRoomSignals, type RoomSpeaker,
} from "@/lib/data";
import { GROUP_VOICE_LIMIT, startsVoiceLink, VOICE_LIMIT } from "@/lib/game-rooms";
import { cn } from "@/lib/utils";

import { UserAvatar } from "./user-avatar";
import { setCallBubbleState } from "@/lib/call-bubble";

const ICE: RTCConfiguration = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
type VoiceSignal = { from_id: string; kind: string; sdp: string };
/** Where a voice chat keeps its seats and connection details: a game room or a group. */
type VoiceApi = {
  key: readonly unknown[];
  speakers: ReturnType<typeof roomSpeakersQuery>;
  join: () => Promise<void>;
  leave: () => Promise<void>;
  keep: () => Promise<void>;
  send: (toId: string, kind: "offer" | "answer", sdp: string) => Promise<void>;
  take: () => Promise<VoiceSignal[]>;
};
type Peer = { key: string; pc: RTCPeerConnection; audio: HTMLAudioElement; timer: number };

/** Resolves once the connection has collected its addresses, so one message carries the whole description. */
async function completeIce(pc: RTCPeerConnection) {
  if (pc.iceGatheringState === "complete") return;
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      pc.removeEventListener("icegatheringstatechange", changed);
      if (pc.localDescription?.sdp.includes("a=candidate:")) resolve();
      else reject(new Error("Bağlantı adresleri alınamadı"));
    }, 5000);
    function changed() {
      if (pc.iceGatheringState !== "complete") return;
      window.clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", changed);
      resolve();
    }
    pc.addEventListener("icegatheringstatechange", changed);
  });
}

/** A game room's voice chat. */
export function useRoomVoice(roomId: string, meId: string) {
  return useVoice(useMemo((): VoiceApi => ({
    key: ["room-speakers", roomId], speakers: roomSpeakersQuery(roomId),
    join: () => joinRoomVoice(roomId, meId), leave: () => leaveRoomVoice(roomId, meId), keep: () => keepRoomSeat(roomId, meId),
    send: (toId, kind, sdp) => sendRoomSignal(roomId, meId, toId, kind, sdp), take: () => takeRoomSignals(roomId, meId),
  }), [roomId, meId]), meId);
}

/** A group's voice chat. */
export function useCommunityVoice(communityId: string, meId: string) {
  return useVoice(useMemo((): VoiceApi => ({
    key: ["community-speakers", communityId], speakers: communitySpeakersQuery(communityId) as VoiceApi["speakers"],
    join: () => joinCommunityVoice(communityId, meId), leave: () => leaveCommunityVoice(communityId, meId), keep: () => keepCommunitySeat(communityId, meId),
    send: (toId, kind, sdp) => sendCommunitySignal(communityId, meId, toId, kind, sdp), take: () => takeCommunitySignals(communityId, meId),
  }), [communityId, meId]), meId);
}

/** The voice chat for this tab: one direct audio link to every other speaker, microphone released on exit. */
function useVoice(api: VoiceApi, meId: string) {
  const client = useQueryClient();
  const speakers = useQuery(api.speakers);
  const [joined, setJoined] = useState(false);
  const [busy, setBusy] = useState(false);
  const [muted, setMuted] = useState(false);
  const [links, setLinks] = useState<Record<string, RTCPeerConnectionState>>({});
  const stream = useRef<MediaStream | null>(null);
  const peers = useRef(new Map<string, Peer>());
  const retryAt = useRef(new Map<string, number>());
  const joinedAt = useRef(0);
  const live = useRef(false);

  const closePeer = useCallback((userId: string) => {
    const peer = peers.current.get(userId);
    if (!peer) return;
    window.clearTimeout(peer.timer);
    peer.pc.onconnectionstatechange = null;
    peer.pc.ontrack = null;
    peer.pc.close();
    peer.audio.srcObject = null;
    peers.current.delete(userId);
    setLinks((prev) => { const { [userId]: _gone, ...rest } = prev; return rest; });
  }, []);

  const stop = useCallback(() => {
    live.current = false;
    for (const userId of [...peers.current.keys()]) closePeer(userId);
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    retryAt.current.clear();
    setJoined(false);
    setMuted(false);
  }, [closePeer]);

  const openPeer = useCallback((userId: string, key: string) => {
    closePeer(userId);
    const media = stream.current;
    if (!media) throw new Error("Mikrofon kapalı");
    const pc = new RTCPeerConnection(ICE);
    const audio = new Audio();
    audio.autoplay = true;
    media.getTracks().forEach((track) => pc.addTrack(track, media));
    pc.ontrack = (event) => {
      audio.srcObject = event.streams[0] ?? new MediaStream([event.track]);
      void audio.play().catch(() => undefined);
    };
    pc.onconnectionstatechange = () => {
      setLinks((prev) => ({ ...prev, [userId]: pc.connectionState }));
      if (pc.connectionState === "failed") { retryAt.current.set(userId, Date.now() + 8000); closePeer(userId); }
    };
    // A link that never connects is dropped so the next check can try again.
    const timer = window.setTimeout(() => { if (pc.connectionState !== "connected") { retryAt.current.set(userId, Date.now() + 3000); closePeer(userId); } }, 25_000);
    peers.current.set(userId, { key, pc, audio, timer });
    setLinks((prev) => ({ ...prev, [userId]: "connecting" }));
    return pc;
  }, [closePeer]);

  const offer = useCallback(async (other: RoomSpeaker) => {
    try {
      const pc = openPeer(other.user_id, other.joined_at);
      await pc.setLocalDescription(await pc.createOffer());
      await completeIce(pc);
      const sdp = pc.localDescription?.sdp;
      if (!sdp || peers.current.get(other.user_id)?.pc !== pc) return;
      await api.send(other.user_id, "offer", sdp);
    } catch {
      retryAt.current.set(other.user_id, Date.now() + 8000);
      closePeer(other.user_id);
    }
  }, [closePeer, api, openPeer]);

  const receive = useCallback(async (signal: VoiceSignal) => {
    try {
      if (signal.kind === "answer") {
        const peer = peers.current.get(signal.from_id);
        if (peer?.pc.signalingState === "have-local-offer") await peer.pc.setRemoteDescription({ type: "answer", sdp: signal.sdp });
        return;
      }
      const pc = openPeer(signal.from_id, "answer");
      await pc.setRemoteDescription({ type: "offer", sdp: signal.sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await completeIce(pc);
      const sdp = pc.localDescription?.sdp;
      if (!sdp || peers.current.get(signal.from_id)?.pc !== pc) return;
      await api.send(signal.from_id, "answer", sdp);
    } catch {
      closePeer(signal.from_id);
    }
  }, [closePeer, api, openPeer]);

  // Keep one link per other speaker; the speaker with the smaller id starts it.
  const list = speakers.data;
  const fetchedAt = speakers.dataUpdatedAt;
  useEffect(() => {
    if (!joined || !list || fetchedAt < joinedAt.current) return;
    if (!list.some((speaker) => speaker.user_id === meId)) {
      stop();
      toast.error("Sesli sohbetten ayrıldın: bağlantın koptu ya da çıkarıldın.");
      return;
    }
    const others = new Map(list.filter((speaker) => speaker.user_id !== meId).map((speaker) => [speaker.user_id, speaker]));
    for (const [userId, peer] of peers.current) {
      const speaker = others.get(userId);
      if (!speaker || (startsVoiceLink(meId, userId) && peer.key !== speaker.joined_at)) closePeer(userId);
    }
    for (const speaker of others.values()) {
      if (peers.current.has(speaker.user_id) || !startsVoiceLink(meId, speaker.user_id)) continue;
      if ((retryAt.current.get(speaker.user_id) ?? 0) > Date.now()) continue;
      void offer(speaker);
    }
  }, [joined, list, fetchedAt, meId, offer, closePeer, stop]);

  // While seated: collect connection details sent to me and keep the seat alive.
  useEffect(() => {
    if (!joined) return;
    let reading = false;
    const signals = window.setInterval(() => {
      if (reading) return;
      reading = true;
      void api.take()
        .then(async (rows) => { for (const row of rows) if (live.current) await receive(row); })
        .catch(() => undefined)
        .finally(() => { reading = false; });
    }, 2000);
    const seat = window.setInterval(() => void api.keep().catch(() => undefined), 12_000);
    return () => { window.clearInterval(signals); window.clearInterval(seat); };
  }, [joined, api, receive]);
  useEffect(() => {
    setCallBubbleState(joined);
    return () => { setCallBubbleState(false); };
  }, [joined]);

  // Leaving the page hangs up and frees the seat.
  useEffect(() => () => {
    if (!live.current) return;
    stop();
    void api.leave().catch(() => undefined);
  }, [api, stop]);

  async function join() {
    setBusy(true);
    try {
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = media;
      await api.join();
      joinedAt.current = Date.now();
      live.current = true;
      setJoined(true);
      await client.invalidateQueries({ queryKey: api.key });
    } catch (error) {
      stream.current?.getTracks().forEach((track) => track.stop());
      stream.current = null;
      toast.error(error instanceof DOMException ? "Mikrofon açılamadı. Tarayıcıdan mikrofon izni ver." : error instanceof Error ? error.message : "Sesli sohbete katılınamadı");
    } finally {
      setBusy(false);
    }
  }
  async function leave() {
    stop();
    await api.leave().catch(() => undefined);
    await client.invalidateQueries({ queryKey: api.key });
  }
  function toggleMute() {
    const next = !muted;
    stream.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMuted(next);
  }
  return { speakers: list ?? [], loading: speakers.isPending, joined, busy, muted, links, join, leave, toggleMute };
}

export type RoomVoice = ReturnType<typeof useRoomVoice>;

/** The five voice seats of a room with the join, mute and leave controls. */
export function RoomVoicePanel({ voice, roomId, meId, canModerate }: { voice: RoomVoice; roomId: string; meId: string; canModerate: boolean }) {
  return <VoicePanel voice={voice} meId={meId} canModerate={canModerate} limit={VOICE_LIMIT} speakersKey={["room-speakers", roomId]} onRemove={(userId) => removeRoomSpeaker(roomId, userId)} />;
}

/** The voice seats of a group. */
export function CommunityVoicePanel({ voice, communityId, meId, canModerate }: { voice: RoomVoice; communityId: string; meId: string; canModerate: boolean }) {
  return <VoicePanel voice={voice} meId={meId} canModerate={canModerate} limit={GROUP_VOICE_LIMIT} speakersKey={["community-speakers", communityId]} onRemove={(userId) => removeCommunitySpeaker(communityId, userId)} />;
}

function VoicePanel({ voice, meId, canModerate, limit, speakersKey, onRemove }: { voice: RoomVoice; meId: string; canModerate: boolean; limit: number; speakersKey: readonly unknown[]; onRemove: (userId: string) => Promise<void> }) {
  const client = useQueryClient();
  const full = voice.speakers.length >= limit;
  const seats = Array.from({ length: limit }, (_, index) => voice.speakers[index] ?? null);
  async function remove(userId: string) {
    try {
      await onRemove(userId);
      await client.invalidateQueries({ queryKey: speakersKey });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Çıkarılamadı");
    }
  }
  return (
    <section aria-label="Sesli sohbet" className="space-y-4 p-4">
      <p className="text-sm text-muted-foreground">Aynı anda en fazla {limit} kişi konuşur. Konuşanları duymak için sesli sohbete katıl; yer yoksa sohbetten yazabilirsin.</p>
      <ul className={cn("grid gap-2", limit > 5 ? "grid-cols-4" : "grid-cols-5")}>
        {seats.map((speaker, index) => (
          <li key={speaker?.user_id ?? `empty-${index}`} data-testid="voice-seat" className="flex min-w-0 flex-col items-center gap-1 text-center">
            {speaker?.profile ? (
              <>
                <span className="relative">
                  <UserAvatar person={speaker.profile} className="size-12" />
                  {canModerate && speaker.user_id !== meId ? (
                    <button type="button" aria-label={`${speaker.profile.username} oyuncusunu sesli sohbetten çıkar`} onClick={() => void remove(speaker.user_id)} className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-destructive text-destructive-foreground"><UserMinus className="size-3.5" /></button>
                  ) : null}
                </span>
                <span className="w-full truncate text-xs font-bold">{speaker.profile.username}</span>
                <span className="text-[10px] text-muted-foreground">
                  {speaker.user_id === meId ? (voice.muted ? "Sessizde" : "Sen") : !voice.joined ? "Konuşuyor" : voice.links[speaker.user_id] === "connected" ? "Bağlı" : "Bağlanıyor…"}
                </span>
              </>
            ) : (
              <>
                <span className="grid size-12 place-items-center rounded-full border border-dashed border-border text-muted-foreground"><Mic className="size-5" aria-hidden="true" /></span>
                <span className="text-xs text-muted-foreground">Boş</span>
              </>
            )}
          </li>
        ))}
      </ul>
      {voice.joined ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={voice.toggleMute}>{voice.muted ? <MicOff /> : <Mic />}{voice.muted ? "Mikrofonu aç" : "Mikrofonu kapat"}</Button>
          <Button variant="destructive" onClick={() => void voice.leave()}><PhoneOff />Ayrıl</Button>
        </div>
      ) : (
        <Button disabled={voice.busy || voice.loading || full} onClick={() => void voice.join()}>
          {voice.busy ? <Loader2 className="animate-spin" /> : <Mic />}{full ? "Sesli sohbet dolu" : "Sesli sohbete katıl"}
        </Button>
      )}
    </section>
  );
}
