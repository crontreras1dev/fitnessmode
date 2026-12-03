export type AnalyticsEvent = {
  profile_id: string;
  created_at: string;
  event_type: "view" | "click";
  target: string | null;
};

export function analyticsDays(value: string | string[] | undefined) {
  return value === "7" ? 7 : value === "90" ? 90 : 30;
}

export function summarizeEvents(events: AnalyticsEvent[], days: number, now = new Date()) {
  const end = new Date(now);
  end.setUTCHours(0, 0, 0, 0);
  const daily = Array.from({ length: days }, (_, index) => ({
    day: new Date(end.getTime() - (days - index - 1) * 86400000).toISOString().slice(0, 10),
    views: 0,
    clicks: 0,
  }));
  const byDay = new Map(daily.map((row) => [row.day, row]));
  const channels = new Map<string, number>();
  const profiles = new Map<string, { id: string; views: number; clicks: number }>();
  for (const event of events) {
    const day = byDay.get(event.created_at.slice(0, 10));
    if (!day) continue;
    day[event.event_type === "view" ? "views" : "clicks"]++;
    const profile = profiles.get(event.profile_id) ?? { id: event.profile_id, views: 0, clicks: 0 };
    profile[event.event_type === "view" ? "views" : "clicks"]++;
    profiles.set(profile.id, profile);
    if (event.event_type === "click" && event.target) {
      channels.set(event.target, (channels.get(event.target) ?? 0) + 1);
    }
  }
  const views = daily.reduce((sum, row) => sum + row.views, 0);
  const clicks = daily.reduce((sum, row) => sum + row.clicks, 0);
  return {
    daily,
    views,
    clicks,
    ratio: views ? (clicks / views) * 100 : 0,
    channels: Array.from(channels, ([target, count]) => ({ target, count })).sort(
      (a, b) => b.count - a.count,
    ),
    profiles: Array.from(profiles.values()).sort(
      (a, b) => b.views - a.views || a.id.localeCompare(b.id),
    ),
  };
}
