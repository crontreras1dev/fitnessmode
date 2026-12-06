"use server";

import { headers } from "next/headers";
import { hashIp } from "@/lib/hash-ip";
import { createAdminClient } from "@/lib/supabase/admin";
import { reviewSchema } from "@/lib/validation/review";

export type SubmitReviewResult =
  { ok: true } | { ok: false; error: "invalid" | "duplicate" | "unavailable" };

function clientIp(headerList: Awaited<ReturnType<typeof headers>>) {
  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headerList.get("x-real-ip");
}

export async function submitReview(profileId: string, input: unknown): Promise<SubmitReviewResult> {
  const parsed = reviewSchema.safeParse(input);
  // The honeypot check lives in the schema: a filled "website" fails max(0) and
  // is silently accepted below instead of erroring, so bots see a normal success.
  const honeypotFilled =
    input &&
    typeof input === "object" &&
    typeof (input as { website?: unknown }).website === "string"
      ? (input as { website: string }).website.length > 0
      : false;
  if (honeypotFilled) return { ok: true };
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = createAdminClient();
  if (!supabase) {
    console.error("submitReview: SUPABASE_SERVICE_ROLE_KEY not configured");
    return { ok: false, error: "unavailable" };
  }

  const ip = clientIp(await headers()) ?? "unknown";
  const { data: status, error } = await supabase.rpc("submit_trainer_review", {
    p_profile_id: profileId,
    p_rating: parsed.data.rating,
    p_testimonial: parsed.data.testimonial || undefined,
    p_name: parsed.data.name || undefined,
    p_ip_hash: hashIp(ip, profileId),
  });

  if (error || !status) {
    console.error("submitReview RPC failed:", error?.message ?? "empty status", { profileId });
    return { ok: false, error: "unavailable" };
  }
  if (status === "inactive" || status === "invalid") {
    console.error("submitReview rejected by RPC:", status, { profileId });
  }
  if (status === "duplicate") return { ok: false, error: "duplicate" };
  if (status !== "ok") return { ok: false, error: "invalid" };
  return { ok: true };
}
