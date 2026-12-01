import "server-only";
import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Single-admin gate: only the user id pinned in ADMIN_USER_ID is an admin. */
export function isAdminUser(user: User | null | undefined) {
  const adminId = process.env.ADMIN_USER_ID;
  return Boolean(adminId && user?.id === adminId);
}

/**
 * Signed-in user + service-role client when the user is the admin,
 * otherwise null. Service writes bypass RLS, so callers must keep
 * the check here as the only entry point.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isAdminUser(user)) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  return { user: user!, admin };
}
