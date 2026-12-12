import { describe, expect, it, vi, beforeEach } from "vitest";
import { parseLiveMeta, streamDestinationsSchema, streamOwner, streamPlatform, streamRoom, validStreamDestination } from "@/lib/streaming";
const mocks = vi.hoisted(() => ({ participants: vi.fn(), active: vi.fn(), start: vi.fn(), stop: vi.fn(), list: vi.fn(), remove: vi.fn(), meta: vi.fn() }));
vi.mock("livekit-server-sdk", () => ({
  AccessToken: class { grant: unknown; constructor(_k: string, _s: string, public options: { identity: string }) {} addGrant(g: unknown) { this.grant = g; } toJwt() { return Promise.resolve(JSON.stringify({ identity: this.options.identity, grant: this.grant })); } },
  EgressClient: class { listEgress = mocks.active; startRoomCompositeEgress = mocks.start; stopEgress = mocks.stop; },
  RoomServiceClient: class { listParticipants = mocks.participants; listRooms = mocks.list; deleteRoom = mocks.remove; updateRoomMetadata = mocks.meta; },
  StreamOutput: class { constructor(public input: unknown) {} },
  StreamProtocol: { RTMP: 0 }, EncodingOptionsPreset: { H264_720P_30: 1 },
}));
import { liveRooms, startStream, stopStream, watchStream } from "@/lib/streaming.server";
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("LIVEKIT_URL", "wss://test.livekit.cloud");
  vi.stubEnv("LIVEKIT_API_KEY", "test-only");
  vi.stubEnv("LIVEKIT_API_SECRET", "test-only");
  mocks.participants.mockResolvedValue([{ identity: "user-a", tracks: [{ type: 1 }] }]);
  mocks.active.mockResolvedValue([]);
  mocks.list.mockResolvedValue([]);
});
describe("stream destination safety", () => {
  it("allows YouTube, Twitch, Facebook and TikTok", () => {
    expect(streamPlatform("rtmp://a.rtmp.youtube.com/live2/test-key")).toBe("youtube");
    expect(streamPlatform("rtmp://live.twitch.tv/app/test-key")).toBe("twitch");
    expect(streamPlatform("rtmps://live-api-s.facebook.com:443/rtmp/test-key")).toBe("facebook");
    expect(streamPlatform("rtmp://push-rtmp-l1-va01.tiktokcdn.com/live/test-key?expire=1")).toBe("tiktok");
  });
  it("rejects look-alike TikTok hosts", () => {
    for (const url of ["rtmp://tiktokcdn.com.evil.test/live/key", "rtmp://eviltiktokcdn.com/live/key", "rtmp://.tiktokcdn.com/live/key", "rtmp://push.tiktokcdn.com/live/", "rtmp://push.tiktokcdn.com:8080/live/key", "http://push.tiktokcdn.com/live/key"]) expect(validStreamDestination(url)).toBe(false);
  });
  it("rejects arbitrary destinations and deceptive URLs", () => {
    for (const url of ["http://localhost/video", "rtmp://a.rtmp.youtube.com.evil.test/live2/key", "rtmp://live.twitch.tv:22/app/key", "rtmp://user@live.twitch.tv/app/key", "rtmp://live.twitch.tv/app/", "rtmp://live.twitch.tv/app/key?other=1"]) expect(validStreamDestination(url)).toBe(false);
  });
  it("requires an external platform and at most one address per platform", () => {
    expect(streamDestinationsSchema.safeParse({ destinations: [] }).success).toBe(false);
    expect(streamDestinationsSchema.safeParse({ destinations: ["rtmp://live.twitch.tv/app/a", "rtmp://live.twitch.tv/app/b"] }).success).toBe(false);
    expect(streamDestinationsSchema.safeParse({ destinations: ["rtmp://a.tiktokcdn.com/live/a", "rtmp://b.tiktokcdn-us.com/live/b"] }).success).toBe(false);
    expect(streamDestinationsSchema.safeParse({ destinations: ["rtmp://live.twitch.tv/app/a", "rtmp://a.tiktokcdn.com/live/a"] }).success).toBe(true);
  });
});
it("uses the caller's room, not a room supplied by the browser", async () => {
  expect(streamRoom("user-a")).toBe("mc-stream-user-a");
  await startStream("user-a", ["rtmp://live.twitch.tv/app/test-key"]);
  expect(mocks.start.mock.calls[0]?.[0]).toBe("mc-stream-user-a");
});
it("does not start a stream without the caller's video", async () => {
  mocks.participants.mockResolvedValue([{ identity: "user-b", tracks: [{ type: 1 }] }]);
  await expect(startStream("user-a", ["rtmp://live.twitch.tv/app/test-key"])).rejects.toThrow();
  expect(mocks.start).not.toHaveBeenCalled();
});
it("does not start a second active broadcast", async () => {
  mocks.active.mockResolvedValue([{ egressId: "existing" }]);
  await expect(startStream("user-a", ["rtmp://live.twitch.tv/app/test-key"])).rejects.toThrow();
  expect(mocks.start).not.toHaveBeenCalled();
});
it("stops the caller's active egress and removes their room", async () => {
  mocks.active.mockResolvedValue([{ egressId: "own-egress" }]); mocks.list.mockResolvedValue([{}]);
  await stopStream("user-a");
  expect(mocks.stop).toHaveBeenCalledWith("own-egress");
  expect(mocks.remove).toHaveBeenCalledWith("mc-stream-user-a");
});

it("validates destinations before any provider call", () => {
  expect(streamDestinationsSchema.safeParse({ destinations: ["rtmp://127.0.0.1/app/key"] }).success).toBe(false);
});

describe("streams inside MarkChat", () => {
  it("rejects MarkChat-only broadcasts before contacting LiveKit", async () => {
    await expect(startStream("user-a", [])).rejects.toThrow("En az bir platform");
    expect(mocks.participants).not.toHaveBeenCalled();
    expect(mocks.start).not.toHaveBeenCalled();
    expect(mocks.meta).not.toHaveBeenCalled();
  });
  it("does not show a broadcast in MarkChat if external egress fails", async () => {
    mocks.start.mockRejectedValueOnce(new Error("provider unavailable"));
    await expect(startStream("user-a", ["rtmp://live.twitch.tv/app/test-key"])).rejects.toThrow();
    expect(mocks.meta).not.toHaveBeenCalled();
  });
  it("marks the room live with the title only after the start checks pass", async () => {
    await startStream("user-a", ["rtmp://live.twitch.tv/app/test-key"], "Gece maçı");
    expect(mocks.start).toHaveBeenCalledOnce();
    expect(mocks.start.mock.invocationCallOrder[0]).toBeLessThan(mocks.meta.mock.invocationCallOrder[0] ?? 0);
    expect(mocks.meta).toHaveBeenCalledWith("mc-stream-user-a", JSON.stringify({ live: true, title: "Gece maçı" }));
  });
  it("does not start again while already live in MarkChat", async () => {
    mocks.list.mockResolvedValue([{ name: "mc-stream-user-a", metadata: JSON.stringify({ live: true, title: "" }) }]);
    await expect(startStream("user-a", ["rtmp://live.twitch.tv/app/test-key"])).rejects.toThrow();
    expect(mocks.meta).not.toHaveBeenCalled();
  });
  it("lists only rooms the server marked live that still have a broadcaster", async () => {
    mocks.list.mockResolvedValue([
      { name: "mc-stream-user-a", metadata: JSON.stringify({ live: true, title: "Açık" }), numPublishers: 1 },
      { name: "mc-stream-user-b", metadata: "", numPublishers: 1 },
      { name: "mc-stream-user-c", metadata: JSON.stringify({ live: true }), numPublishers: 0 },
      { name: "baska-oda", metadata: JSON.stringify({ live: true }), numPublishers: 1 },
    ]);
    expect(await liveRooms()).toEqual([{ userId: "user-a", title: "Açık" }]);
  });
  it("gives viewers watch-only access and nothing when the stream is off", async () => {
    expect(await watchStream("viewer", "user-a")).toEqual({ live: false });
    mocks.list.mockResolvedValue([{ name: "mc-stream-user-a", metadata: JSON.stringify({ live: true, title: "Açık" }) }]);
    const access = await watchStream("viewer", "user-a");
    if (!access.live) throw new Error("expected live");
    const token = JSON.parse(access.token) as { identity: string; grant: Record<string, unknown> };
    expect(token.identity).toBe("viewer-viewer");
    expect(token.grant).toMatchObject({ room: "mc-stream-user-a", canPublish: false, canPublishData: false, canSubscribe: true });
  });
  it("reads room metadata defensively", () => {
    expect(parseLiveMeta("not json")).toEqual({ live: false, title: "" });
    expect(parseLiveMeta(JSON.stringify({ live: "yes" })).live).toBe(false);
    expect(streamOwner("mc-stream-")).toBeNull();
  });
});
