"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import type { Database } from "@/lib/db/types";

type Notification = Database["public"]["Tables"]["admin_notifications"]["Row"];
type Failure = { ok: false; error: "unavailable" | "unauthorized" | "invalid" };
type NotificationResult =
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

export async function getNotifications(page = 0): Promise<NotificationResult> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "unauthorized" };
  if (!Number.isSafeInteger(page) || page < 0 || page > 1000000) {
    return { ok: false, error: "invalid" };
  }
  const snapshotAt = new Date().toISOString();
  const [list, unread] = await Promise.all([
    ctx.admin
      .from("admin_notifications")
      .select("id, event_type, profile_id, trainer_name, created_at, read_at")
      .lte("created_at", snapshotAt)
      .order("id", { ascending: false })
      .range(page * 20, page * 20 + 20),
    ctx.admin
      .from("admin_notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null)
      .lte("created_at", snapshotAt),
  ]);
  if (list.error || unread.error) return { ok: false, error: "unavailable" };
  return {
    ok: true,
    notifications: list.data.slice(0, 20),
    unread: unread.count ?? 0,
    hasMore: list.data.length > 20,
    snapshotAt,
  };
}

export async function markNotificationsRead(input: unknown): Promise<{ ok: true } | Failure> {
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: "unauthorized" };
  const parsed = readSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const now = new Date().toISOString();
  let query = ctx.admin.from("admin_notifications").update({ read_at: now }).is("read_at", null);
  if ("id" in parsed.data) query = query.eq("id", parsed.data.id);
  else {
    if (parsed.data.before > now) return { ok: false, error: "invalid" };
    query = query.lte("created_at", parsed.data.before);
  }
  const { error } = await query;
  return error ? { ok: false, error: "unavailable" } : { ok: true };
}
