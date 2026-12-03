import { describe, expect, it } from "vitest";
import { filterModerationProfiles, type StatusFilter } from "../src/lib/moderation";

const profiles = [
  { id: "pending", status: "pending" as const, created_at: "2026-12-02T00:00:00Z" },
  { id: "active", status: "active" as const, created_at: "2026-12-03T00:00:00Z" },
  { id: "suspended", status: "suspended" as const, created_at: "2026-12-01T00:00:00Z" },
];

describe("moderation filters", () => {
  it("uses strict newest-first order across statuses", () => {
    expect(filterModerationProfiles(profiles, "all", "newest").map((row) => row.id)).toEqual([
      "active",
      "pending",
      "suspended",
    ]);
  });
  it("uses strict oldest-first order across statuses", () => {
    expect(filterModerationProfiles(profiles, "all", "oldest").map((row) => row.id)).toEqual([
      "suspended",
      "pending",
      "active",
    ]);
  });
  it.each<StatusFilter>(["pending", "active", "suspended"])("filters by %s", (status) => {
    expect(filterModerationProfiles(profiles, status, "newest")).toEqual(
      profiles.filter((row) => row.status === status),
    );
  });
  it("handles empty results and leaves the input intact", () => {
    const before = [...profiles];
    filterModerationProfiles(profiles, "all", "oldest");
    expect(profiles).toEqual(before);
    expect(filterModerationProfiles([], "all", "newest")).toEqual([]);
    expect(filterModerationProfiles(profiles.slice(0, 1), "active", "newest")).toEqual([]);
  });
  it("compares instants correctly across time zones and breaks ties consistently", () => {
    const rows = [
      { id: "b", status: "pending" as const, created_at: "2026-12-02T01:00:00+02:00" },
      { id: "a", status: "pending" as const, created_at: "2026-12-01T23:00:00Z" },
      { id: "c", status: "pending" as const, created_at: "2026-12-02T00:00:00Z" },
    ];
    expect(filterModerationProfiles(rows, "pending", "oldest").map((row) => row.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});
