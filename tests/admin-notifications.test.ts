import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getNotifications,
  markNotificationsRead,
} from "../src/app/[locale]/(dashboard)/admin/notification-actions";

const { requireAdmin, from, query, result } = vi.hoisted(() => {
  const result = vi.fn();
  const query: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const method of ["select", "lte", "order", "range", "is", "eq", "update"]) {
    query[method] = vi.fn(() => query);
  }
  query.then = vi.fn((resolve, reject) => Promise.resolve(result()).then(resolve, reject));
  return { requireAdmin: vi.fn(), from: vi.fn(() => query), query, result };
});
vi.mock("@/lib/admin", () => ({ requireAdmin }));

beforeEach(() => {
  vi.clearAllMocks();
  result.mockReset().mockReturnValue({ data: [], count: 0, error: null });
  requireAdmin.mockResolvedValue({ admin: { from } });
});

describe("admin notifications", () => {
  it("denies reads and writes to anyone other than the configured admin", async () => {
    requireAdmin.mockResolvedValue(null);
    expect(await getNotifications()).toEqual({ ok: false, error: "unauthorized" });
    expect(await markNotificationsRead({ id: 1 })).toEqual({ ok: false, error: "unauthorized" });
    expect(from).not.toHaveBeenCalled();
  });

  it("validates pagination and read inputs", async () => {
    for (const page of [-1, 0.5, Infinity, 1000001]) {
      expect(await getNotifications(page)).toEqual({ ok: false, error: "invalid" });
    }
    for (const input of [
      {},
      { id: 0 },
      { id: "1" },
      { before: "yesterday" },
      { id: 1, before: "2026-01-01T00:00:00.000Z" },
    ]) {
      expect(await markNotificationsRead(input)).toEqual({ ok: false, error: "invalid" });
    }
    expect(from).not.toHaveBeenCalled();
  });

  it("returns paginated history plus an independent unread count", async () => {
    const rows = Array.from({ length: 21 }, (_, index) => ({ id: index + 1 }));
    result
      .mockReturnValueOnce({ data: rows, error: null })
      .mockReturnValueOnce({ count: 35, error: null });
    const response = await getNotifications(1);
    expect(response).toMatchObject({ ok: true, unread: 35, hasMore: true });
    if (response.ok) expect(response.notifications).toHaveLength(20);
    expect(query.range).toHaveBeenCalledWith(20, 40);
    expect(query.is).toHaveBeenCalledWith("read_at", null);
    expect(query.order).toHaveBeenCalledWith("id", { ascending: false });
  });

  it("marks one notification as read without changing profile status", async () => {
    expect(await markNotificationsRead({ id: 42 })).toEqual({ ok: true });
    expect(from).toHaveBeenCalledWith("admin_notifications");
    expect(from).toHaveBeenCalledTimes(1);
    expect(query.eq).toHaveBeenCalledWith("id", 42);
    expect(query.is).toHaveBeenCalledWith("read_at", null);
    expect(query.update).toHaveBeenCalledWith({ read_at: expect.any(String) });
  });

  it("marks all only up to the displayed snapshot", async () => {
    const before = "2026-01-01T00:00:00.000Z";
    expect(await markNotificationsRead({ before })).toEqual({ ok: true });
    expect(query.lte).toHaveBeenCalledWith("created_at", before);
    expect(query.eq).not.toHaveBeenCalled();
  });

  it("rejects future cutoffs without executing an update", async () => {
    expect(await markNotificationsRead({ before: "9999-01-01T00:00:00.000Z" })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(result).not.toHaveBeenCalled();
  });

  it("reports database failures instead of an empty inbox or a successful update", async () => {
    result.mockReturnValue({ data: null, count: null, error: { message: "Unavailable" } });
    expect(await getNotifications()).toEqual({ ok: false, error: "unavailable" });
    expect(await markNotificationsRead({ id: 1 })).toEqual({ ok: false, error: "unavailable" });
  });
});
