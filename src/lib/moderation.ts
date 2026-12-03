import type { Database } from "@/lib/db/types";

type ProfileStatus = Database["public"]["Enums"]["profile_status"];
export type StatusFilter = ProfileStatus | "all";
export type DateOrder = "newest" | "oldest";

export function filterModerationProfiles<
  T extends { id: string; status: ProfileStatus; created_at: string },
>(profiles: T[], status: StatusFilter, order: DateOrder): T[] {
  return profiles
    .filter((profile) => status === "all" || profile.status === status)
    .sort((a, b) => {
      const difference = Date.parse(a.created_at) - Date.parse(b.created_at);
      return (order === "oldest" ? difference : -difference) || a.id.localeCompare(b.id);
    });
}
