import "server-only";
import { createHash } from "node:crypto";

/** Salted, per-profile IP hash: dedups repeat events without storing raw IPs or correlating a visitor across profiles. */
export function hashIp(ip: string, profileId: string) {
  const salt = process.env.TRACK_IP_SALT ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createHash("sha256").update(`${salt}:${profileId}:${ip}`).digest("hex");
}
