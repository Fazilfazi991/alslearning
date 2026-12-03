import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as schedule } from "./route";
import { POST as control } from "./[classId]/control/route";
import { GET as playRecording } from "../recorded-classes/[id]/playback/route";
import { POST as uploadRecording } from "../admin/recorded-classes/[id]/upload/route";

const mocks = vi.hoisted(() => ({
  database: { from: vi.fn(), rpc: vi.fn(), auth: { getUser: vi.fn() } },
  authorize: vi.fn(),
  reconcile: vi.fn(),
  playback: vi.fn(),
  upload: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient: async () => mocks.database }));
vi.mock("@/lib/live-class/rate-limit", () => ({ consumeLiveRateLimit: () => ({ allowed: true }) }));
vi.mock("@/lib/live-class/staging-window", () => ({ stagingTestWindowOpen: () => true }));
vi.mock("@/lib/live-class/authorization", async importOriginal => ({
  ...(await importOriginal<typeof import("@/lib/live-class/authorization")>()),
  authorizeLiveClass: mocks.authorize,
}));
vi.mock("@/lib/live-class/transport-reconciliation", () => ({ reconcileClassTransport: mocks.reconcile }));
vi.mock("@/lib/recorded-classes-r2", () => ({
  getRecordedClassPlaybackUrl: mocks.playback,
  beginRecordedClassUpload: mocks.upload,
}));

const classId = "60000000-0000-0000-0000-000000000001";
const context = { params: Promise.resolve({ classId }) };
const post = (url: string, body: object) => new Request(`https://als.test${url}`, {
  method: "POST", headers: { Origin: "https://als.test", Host: "als.test" }, body: JSON.stringify(body),
});

it("leaves authorized published playback and separate Admin uploads available", async () => {
  const recording = { provider: "native", storage_provider: "r2", storage_key: "synthetic-object", status: "published" };
  const recordingContext = { params: Promise.resolve({ id: classId }) };
  let role = "student";
  mocks.database.from.mockImplementation(table => {
    const chain = { select: () => chain, eq: () => chain,
      single: async () => ({ data: table === "profiles" ? { role, is_active: true } : recording }) };
    return chain;
  });
  mocks.database.rpc.mockResolvedValue({ data: {}, error: null });
  mocks.playback.mockResolvedValue({ url: "https://storage.invalid/synthetic" });
  const player = new Request("https://als.test/api/recorded-classes/synthetic/playback");
  expect((await playRecording(player, recordingContext)).status).toBe(200);
  expect(mocks.database.rpc).toHaveBeenCalledWith("recorded_class_payload", { target: classId });
  expect(mocks.playback).toHaveBeenCalledWith(recording.storage_key);
  mocks.database.rpc.mockResolvedValue({ error: { code: "42501" } });
  expect((await playRecording(player, recordingContext)).status).toBe(403);
  expect(mocks.playback).toHaveBeenCalledTimes(1);

  const upload = () => uploadRecording(post("/api/admin/recorded-classes/synthetic/upload", {
    action: "begin", fileName: "synthetic.mp4", contentType: "video/mp4", fileSize: 1024,
  }), recordingContext);
  expect((await upload()).status).toBe(403);
  expect(mocks.upload).not.toHaveBeenCalled();
  role = "admin";
  mocks.upload.mockResolvedValue({ uploadId: "synthetic-upload" });
  expect((await upload()).status).toBe(200);
  expect(mocks.upload).toHaveBeenCalledWith(classId, "synthetic.mp4", "video/mp4");
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("ALS_LIVE_ADMISSION_ENABLED", undefined);
  vi.stubEnv("ALS_LIVE_CLASS_ENABLED", "false");
  mocks.database.auth.getUser.mockResolvedValue({ data: { user: { id: "teacher" } } });
  mocks.authorize.mockResolvedValue({ session: { status: "live", provider: "cloudflare" } });
  mocks.reconcile.mockResolvedValue({ candidates: 1, closedPublications: 1 });
});
afterEach(() => { vi.unstubAllEnvs(); });

it("denies scheduling by an active Teacher before any live session write", async () => {
  const select = { select: () => select, eq: () => select,
    single: async () => ({ data: { role: "teacher", is_active: true } }) };
  mocks.database.from.mockReturnValue(select);
  expect((await schedule(post("/api/live-classes", {}))).status).toBe(403);
  expect(mocks.database.from.mock.calls).toEqual([["profiles"]]);
});

it("denies start but permits the authorized end and reconciliation paths with both holds on", async () => {
  const endpoint = `/api/live-classes/${classId}/control`;
  expect((await control(post(endpoint, { action: "start", mode: "classroom" }), context)).status).toBe(403);
  expect(mocks.authorize).not.toHaveBeenCalled();
  const updates = vi.fn();
  const query = { eq: () => query, in: () => query, is: () => query,
    then: (settle: (value: { error: null }) => unknown) => settle({ error: null }) };
  mocks.database.from.mockImplementation(table => ({
    update: (change: object) => { updates(table, change); return query; },
  }));
  const ended = await control(post(endpoint, { action: "end", mode: "classroom" }), context);
  expect(ended.status).toBe(200);
  expect(await ended.json()).toMatchObject({ status: "completed", closedPublications: 1 });
  expect(mocks.authorize).toHaveBeenCalledWith(mocks.database, "teacher", classId, "manage");
  expect(updates).toHaveBeenCalledWith("live_sessions", expect.objectContaining({ status: "completed" }));
  expect(updates).toHaveBeenCalledWith("live_media_connections", expect.objectContaining({ status: "closed" }));
  expect(updates).toHaveBeenCalledWith("live_attendance_intervals", expect.objectContaining({ ended_reason: "ended" }));
  expect(mocks.reconcile).toHaveBeenCalledWith(mocks.database, classId, { forceAll: true });
  const reconciled = await control(post(endpoint, { action: "reconcile", mode: "classroom" }), context);
  expect(reconciled.status).toBe(200);
  expect(mocks.reconcile).toHaveBeenCalledWith(mocks.database, classId);
});
