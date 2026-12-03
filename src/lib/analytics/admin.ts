import "server-only";
import { requireAdmin } from "@/lib/admin";
import { summarizeEvents, type AnalyticsEvent } from "./summary";

export async function getAdminAnalytics(days: number, profileId?: string) {
  const ctx = await requireAdmin();
  if (!ctx) return null;
  const now = new Date();
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const events: AnalyticsEvent[] = [];
  for (let offset = 0; ; offset += 1000) {
    let query = ctx.admin
      .from("profile_events")
      .select("profile_id, created_at, event_type, target")
      .gte("created_at", start.toISOString())
      .lte("created_at", now.toISOString())
      .order("id");
    if (profileId) query = query.eq("profile_id", profileId);
    const { data, error } = await query.range(offset, offset + 999);
    if (error) throw new Error("Could not load admin analytics");
    events.push(...data);
    if (data.length < 1000) break;
  }
  return { ...summarizeEvents(events, days, now), since: start.toISOString() };
}
