import { describe, expect, it, vi, beforeEach } from "vitest";
import { streamDestinationsSchema, streamRoom, validStreamDestination } from "@/lib/streaming";
const mocks = vi.hoisted(() => ({ participants: vi.fn(), active: vi.fn(), start: vi.fn(), stop: vi.fn(), list: vi.fn(), remove: vi.fn() }));
vi.mock("livekit-server-sdk", () => ({
  AccessToken: class {},
  EgressClient: class { listEgress = mocks.active; startRoomCompositeEgress = mocks.start; stopEgress = mocks.stop; },
  RoomServiceClient: class { listParticipants = mocks.participants; listRooms = mocks.list; deleteRoom = mocks.remove; },
  StreamOutput: class { constructor(public input: unknown) {} },
  StreamProtocol: { RTMP: 0 }, EncodingOptionsPreset: { H264_720P_30: 1 },
}));
import { startStream, stopStream } from "@/lib/streaming.server";
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("LIVEKIT_URL", "wss://test.livekit.cloud");
  vi.stubEnv("LIVEKIT_API_KEY", "test-only");
  vi.stubEnv("LIVEKIT_API_SECRET", "test-only");
  mocks.participants.mockResolvedValue([{ identity: "user-a", tracks: [{ type: 1 }] }]);
  mocks.active.mockResolvedValue([]);
});
describe("stream destination safety", () => {
  it("allows the three intended streaming platforms", () => {
    expect(validStreamDestination("rtmp://a.rtmp.youtube.com/live2/test-key")).toBe(true);
    expect(validStreamDestination("rtmp://live.twitch.tv/app/test-key")).toBe(true);
    expect(validStreamDestination("rtmps://live-api-s.facebook.com:443/rtmp/test-key")).toBe(true);
  });
  it("rejects arbitrary destinations and deceptive URLs", () => {
    for (const url of ["http://localhost/video", "rtmp://a.rtmp.youtube.com.evil.test/live2/key", "rtmp://live.twitch.tv:22/app/key", "rtmp://user@live.twitch.tv/app/key", "rtmp://live.twitch.tv/app/", "rtmp://live.twitch.tv/app/key?other=1"]) expect(validStreamDestination(url)).toBe(false);
  });
  it("requires between one and three distinct platforms", () => {
    expect(streamDestinationsSchema.safeParse({ destinations: [] }).success).toBe(false);
    expect(streamDestinationsSchema.safeParse({ destinations: ["rtmp://live.twitch.tv/app/a", "rtmp://live.twitch.tv/app/b"] }).success).toBe(false);
  });
});
it("uses the caller's room, not a room supplied by the browser", async () => {
  expect(streamRoom("user-a")).toBe("mc-stream-user-a");
  await startStream("user-a", ["rtmp://live.twitch.tv/app/test-key"]);
  expect(mocks.start.mock.calls[0]?.[0]).toBe("mc-stream-user-a");
});
it("does not start a stream without the caller's video", async () => {
  mocks.participants.mockResolvedValue([{ identity: "user-b", tracks: [{ type: 1 }] }]);
  await expect(startStream("user-a", [])).rejects.toThrow();
  expect(mocks.start).not.toHaveBeenCalled();
});
it("does not start a second active broadcast", async () => {
  mocks.active.mockResolvedValue([{ egressId: "existing" }]);
  await expect(startStream("user-a", [])).rejects.toThrow();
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
