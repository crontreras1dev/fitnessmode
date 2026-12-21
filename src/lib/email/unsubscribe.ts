import { createHmac, timingSafeEqual } from "node:crypto";
import { absoluteUrl } from "@/lib/seo/site";

function secret() {
  return process.env.EMAIL_UNSUB_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

/** HMAC token proving an unsubscribe link came from our emails. */
export function unsubscribeToken(profileId: string) {
  return createHmac("sha256", secret()).update(profileId).digest("hex").slice(0, 40);
}

export function verifyUnsubscribeToken(profileId: string, token: string) {
  const expected = unsubscribeToken(profileId);
  return (
    token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected))
  );
}

export function unsubscribeUrl(profileId: string, locale: string) {
  return absoluteUrl(
    `/api/unsubscribe?u=${profileId}&t=${unsubscribeToken(profileId)}&lang=${locale}`,
  );
}
