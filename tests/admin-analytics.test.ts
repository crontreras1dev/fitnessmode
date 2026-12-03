import { describe, expect, it } from "vitest";
import { analyticsDays, summarizeEvents, type AnalyticsEvent } from "../src/lib/analytics/summary";

const now = new Date("2026-12-02T12:00:00Z");
const event = (
  profile_id: string,
  event_type: "view" | "click",
  created_at = now.toISOString(),
  target: string | null = null,
): AnalyticsEvent => ({ profile_id, event_type, created_at, target });

describe("admin analytics", () => {
  it("accepts only supported ranges", () => {
    expect(analyticsDays("7")).toBe(7);
    expect(analyticsDays("90")).toBe(90);
    for (const value of [undefined, "0", "1000", ["7"]]) expect(analyticsDays(value)).toBe(30);
  });
  it("zero fills UTC days and safely handles no views", () => {
    const stats = summarizeEvents([], 7, now);
    expect(stats.daily).toHaveLength(7);
    expect(stats.daily[0].day).toBe("2026-11-26");
    expect(stats.daily[6].day).toBe("2026-12-02");
    expect(stats.ratio).toBe(0);
    expect(stats.channels).toEqual([]);
  });
  it("aggregates totals, channels and rankings, excluding days outside the period", () => {
    const stats = summarizeEvents(
      [
        event("a", "view"),
        event("a", "view"),
        event("b", "view"),
        event("a", "click", undefined, "whatsapp"),
        event("a", "view", "2026-11-20T00:00:00Z"),
      ],
      7,
      now,
    );
    expect(stats.views).toBe(3);
    expect(stats.clicks).toBe(1);
    expect(stats.ratio).toBeCloseTo(100 / 3);
    expect(stats.channels).toEqual([{ target: "whatsapp", count: 1 }]);
    expect(stats.profiles).toEqual([
      { id: "a", views: 2, clicks: 1 },
      { id: "b", views: 1, clicks: 0 },
    ]);
  });
});
