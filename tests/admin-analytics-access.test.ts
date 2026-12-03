import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminAnalytics } from "../src/lib/analytics/admin";

const { requireAdmin, from, query, range } = vi.hoisted(() => {
  const range = vi.fn();
  const query: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const method of ["select", "gte", "lte", "order", "eq"]) query[method] = vi.fn(() => query);
  query.range = range;
  return { requireAdmin: vi.fn(), from: vi.fn(() => query), query, range };
});
vi.mock("@/lib/admin", () => ({ requireAdmin }));

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue({ admin: { from } });
  range.mockResolvedValue({ data: [], error: null });
});

describe("admin analytics access and loading", () => {
  it("does not query events for a non-admin", async () => {
    requireAdmin.mockResolvedValue(null);
    expect(await getAdminAnalytics(7)).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });
  it("scopes trainer analytics and paginates beyond the API row limit", async () => {
    const event = {
      profile_id: "trainer",
      created_at: new Date().toISOString(),
      event_type: "view",
      target: null,
    };
    range
      .mockResolvedValueOnce({ data: Array(1000).fill(event), error: null })
      .mockResolvedValueOnce({ data: [event], error: null });
    const stats = await getAdminAnalytics(7, "trainer");
    expect(stats?.views).toBe(1001);
    expect(query.eq).toHaveBeenCalledWith("profile_id", "trainer");
    expect(range).toHaveBeenNthCalledWith(1, 0, 999);
    expect(range).toHaveBeenNthCalledWith(2, 1000, 1999);
  });
  it("surfaces database errors instead of showing misleading zero totals", async () => {
    range.mockResolvedValue({ data: null, error: { message: "Unavailable" } });
    await expect(getAdminAnalytics(30)).rejects.toThrow("Could not load admin analytics");
  });
});
