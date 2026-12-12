import { AccessToken, EgressClient, EncodingOptionsPreset, RoomServiceClient, StreamOutput, StreamProtocol } from "livekit-server-sdk";
import { parseLiveMeta, streamDestinationsSchema, streamOwner, streamRoom } from "./streaming";

const MAX_VIEWERS = 100;
const MAX_LISTED = 30;

function clients() {
  const url = process.env["LIVEKIT_URL"];
  const key = process.env["LIVEKIT_API_KEY"];
  const secret = process.env["LIVEKIT_API_SECRET"];
  if (!url || !key || !secret) throw new Error("Canlı yayın bağlantısı henüz ayarlanmadı.");
  const host = url.replace(/^wss:/, "https:");
  return { url, key, secret, rooms: new RoomServiceClient(host, key, secret), egress: new EgressClient(host, key, secret) };
}

async function isLive(rooms: RoomServiceClient, room: string) {
  const found = (await rooms.listRooms([room])) ?? [];
  return found.some((r) => parseLiveMeta(r.metadata).live);
}

export async function streamStatus(userId: string) {
  try {
    const { rooms, egress } = clients();
    const live = await isLive(rooms, streamRoom(userId));
    const active = await egress.listEgress({ roomName: streamRoom(userId), active: true });
    return { connected: true, active: live || active.length > 0 };
  } catch { return { connected: false, active: false }; }
}

export async function joinStream(userId: string) {
  try {
    const { url, key, secret, rooms } = clients();
    const room = streamRoom(userId);
    await rooms.createRoom({ name: room, emptyTimeout: 30, departureTimeout: 20, maxParticipants: MAX_VIEWERS });
    const token = new AccessToken(key, secret, { identity: userId, ttl: "5m" });
    token.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: false, canPublishData: false });
    return { url, token: await token.toJwt() };
  } catch { throw new Error("Canlı yayın bağlantısı açılamadı. LiveKit anahtarlarını kontrol et."); }
}

export async function startStream(userId: string, destinations: string[], title = "") {
  streamDestinationsSchema.parse({ destinations, title });
  try {
    const { rooms, egress } = clients();
    const room = streamRoom(userId);
    const participants = await rooms.listParticipants(room);
    if (!participants.some((p) => p.identity === userId && p.tracks.some((t) => t.type === 1))) {
      throw new Error("Önce kamera veya ekran paylaşımını aç.");
    }
    if ((await egress.listEgress({ roomName: room, active: true })).length > 0 || (await isLive(rooms, room))) throw new Error("Zaten açık bir yayının var.");
    await egress.startRoomCompositeEgress(room, new StreamOutput({ protocol: StreamProtocol.RTMP, urls: destinations }), {
      layout: "speaker", encodingOptions: EncodingOptionsPreset.H264_720P_30,
    });
    await rooms.updateRoomMetadata(room, JSON.stringify({ live: true, title }));
    return { ok: true };
  } catch { throw new Error("Yayın başlatılamadı. Açık yayınını, görüntü paylaşımını, platform adreslerini ve LiveKit kotanı kontrol et."); }
}

export async function stopStream(userId: string) {
  try {
    const { rooms, egress } = clients();
    const room = streamRoom(userId);
    const active = await egress.listEgress({ roomName: room, active: true });
    for (const item of active) await egress.stopEgress(item.egressId);
    if (((await rooms.listRooms([room])) ?? []).length > 0) await rooms.deleteRoom(room);
    return { ok: true };
  } catch { throw new Error("Yayın kapatılamadı. Tekrar dene veya LiveKit panelinden yayını durdur."); }
}

/** Broadcasts that are really on air: the room exists, is marked live by the server and still has a publisher. */
export async function liveRooms(): Promise<{ userId: string; title: string }[]> {
  try {
    const { rooms } = clients();
    const out: { userId: string; title: string }[] = [];
    for (const room of (await rooms.listRooms()) ?? []) {
      const userId = streamOwner(room.name);
      const meta = parseLiveMeta(room.metadata);
      if (userId && meta.live && room.numPublishers > 0) out.push({ userId, title: meta.title });
      if (out.length >= MAX_LISTED) break;
    }
    return out;
  } catch { return []; }
}

/** Watch-only access to another player's live room. */
export async function watchStream(viewerId: string, ownerId: string) {
  let title = "";
  try {
    const { url, key, secret, rooms } = clients();
    const room = streamRoom(ownerId);
    const found = ((await rooms.listRooms([room])) ?? []).map((r) => parseLiveMeta(r.metadata)).find((m) => m.live);
    if (!found) return { live: false as const };
    title = found.title;
    const token = new AccessToken(key, secret, { identity: `viewer-${viewerId}`, ttl: "5m" });
    token.addGrant({ roomJoin: true, room, canPublish: false, canSubscribe: true, canPublishData: false });
    return { live: true as const, url, token: await token.toJwt(), title };
  } catch { throw new Error("Yayına bağlanılamadı. Biraz sonra tekrar dene."); }
}
