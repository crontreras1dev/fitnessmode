"use server";

import { z } from "zod";
import { requireOwnProfile } from "@/app/[locale]/(dashboard)/dashboard/data";
import type { Database } from "@/lib/db/types";

type Notification = Database["public"]["Tables"]["trainer_notifications"]["Row"];
type Failure = { ok: false; error: "unavailable" | "invalid" };
export type TrainerNotificationResult =
  | Failure
  | {
      ok: true;
      notifications: Notification[];
      unread: number;
      hasMore: boolean;
      snapshotAt: string;
    };

const readSchema = z.union([
  z.object({ id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER) }).strict(),
  z.object({ before: z.iso.datetime() }).strict(),
]);

export async function getTrainerNotifications(page = 0): Promise<TrainerNotificationResult> {
  const { supabase, profile } = await requireOwnProfile();
  if (!Number.isSafeInteger(page) || page < 0 || page > 1000000) {
    return { ok: false, error: "invalid" };
  }
  const snapshotAt = new Date().toISOString();
  const [list, unread] = await Promise.all([
    supabase
      .from("trainer_notifications")
      .select("id, event_type, profile_id, review_id, created_at, read_at")
      .eq("profile_id", profile.id)
      .lte("created_at", snapshotAt)
      .order("id", { ascending: false })
      .range(page * 20, page * 20 + 20),
    supabase
      .from("trainer_notifications")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", profile.id)
      .is("read_at", null)
      .lte("created_at", snapshotAt),
  ]);
  if (list.error || unread.error) return { ok: false, error: "unavailable" };
  return {
    ok: true,
    notifications: list.data,
    unread: unread.count ?? 0,
    hasMore: list.data.length > 20,
    snapshotAt,
  };
}

export async function markTrainerNotificationsRead(
  input: unknown,
): Promise<{ ok: true } | Failure> {
  const { supabase, profile } = await requireOwnProfile();
  const parsed = readSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const now = new Date().toISOString();
  let query = supabase
    .from("trainer_notifications")
    .update({ read_at: now })
    .eq("profile_id", profile.id)
    .is("read_at", null);
  if ("id" in parsed.data) query = query.eq("id", parsed.data.id);
  else {
    if (parsed.data.before > now) return { ok: false, error: "invalid" };
    query = query.lte("created_at", parsed.data.before);
  }
  const { error } = await query;
  return error ? { ok: false, error: "unavailable" } : { ok: true };
}
