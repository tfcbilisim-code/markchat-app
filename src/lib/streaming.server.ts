import { AccessToken, EgressClient, EncodingOptionsPreset, RoomServiceClient, StreamOutput, StreamProtocol } from "livekit-server-sdk";
import { streamRoom } from "./streaming";

function clients() {
  const url = process.env["LIVEKIT_URL"];
  const key = process.env["LIVEKIT_API_KEY"];
  const secret = process.env["LIVEKIT_API_SECRET"];
  if (!url || !key || !secret) throw new Error("Canlı yayın bağlantısı henüz ayarlanmadı.");
  const host = url.replace(/^wss:/, "https:");
  return { url, key, secret, rooms: new RoomServiceClient(host, key, secret), egress: new EgressClient(host, key, secret) };
}

export async function streamStatus(userId: string) {
  try {
    const { rooms, egress } = clients();
    await rooms.listRooms([streamRoom(userId)]);
    const active = await egress.listEgress({ roomName: streamRoom(userId), active: true });
    return { connected: true, active: active.length > 0 };
  } catch { return { connected: false, active: false }; }
}

export async function joinStream(userId: string) {
  try {
    const { url, key, secret, rooms } = clients();
    const room = streamRoom(userId);
    await rooms.createRoom({ name: room, emptyTimeout: 30, departureTimeout: 20, maxParticipants: 1 });
    const token = new AccessToken(key, secret, { identity: userId, ttl: "5m" });
    token.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: false, canPublishData: false });
    return { url, token: await token.toJwt() };
  } catch { throw new Error("Canlı yayın bağlantısı açılamadı. LiveKit anahtarlarını kontrol et."); }
}

export async function startStream(userId: string, destinations: string[]) {
  try {
    const { rooms, egress } = clients();
    const room = streamRoom(userId);
    const participants = await rooms.listParticipants(room);
    if (!participants.some((p) => p.identity === userId && p.tracks.some((t) => t.type === 1))) {
      throw new Error("Önce kamera veya ekran paylaşımını aç.");
    }
    if ((await egress.listEgress({ roomName: room, active: true })).length > 0) throw new Error("Zaten açık bir yayının var.");
    await egress.startRoomCompositeEgress(room, new StreamOutput({ protocol: StreamProtocol.RTMP, urls: destinations }), {
      layout: "speaker", encodingOptions: EncodingOptionsPreset.H264_720P_30,
    });
    return { ok: true };
  } catch { throw new Error("Yayın başlatılamadı. Açık yayınını, görüntü paylaşımını, platform adreslerini ve LiveKit kotanı kontrol et."); }
}

export async function stopStream(userId: string) {
  try {
    const { rooms, egress } = clients();
    const room = streamRoom(userId);
    const active = await egress.listEgress({ roomName: room, active: true });
    for (const item of active) await egress.stopEgress(item.egressId);
    if ((await rooms.listRooms([room])).length > 0) await rooms.deleteRoom(room);
    return { ok: true };
  } catch { throw new Error("Yayın kapatılamadı. Tekrar dene veya LiveKit panelinden yayını durdur."); }
}
