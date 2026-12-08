"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwnProfile } from "@/app/[locale]/(dashboard)/dashboard/data";
import { trainerProfilePath } from "@/lib/seo/site";
import type { Database } from "@/lib/db/types";

type ReviewRow = Database["public"]["Tables"]["trainer_reviews"]["Row"];
export type Review = Pick<
  ReviewRow,
  "id" | "rating" | "testimonial_text" | "reviewer_name" | "testimonial_status" | "created_at"
>;
type Failure = { ok: false; error: "unavailable" | "invalid" };

export type ReviewsData =
  | Failure
  | {
      ok: true;
      reviews: Review[];
      average: number | null;
      ratingCount: number;
      pending: number;
      approved: number;
      rejected: number;
    };

export async function getReviews(): Promise<ReviewsData> {
  const { supabase, profile } = await requireOwnProfile();
  if (profile.status !== "active") return { ok: false, error: "unavailable" };
  const { data, error } = await supabase
    .from("trainer_reviews")
    .select("id, rating, testimonial_text, reviewer_name, testimonial_status, created_at")
    .eq("profile_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return { ok: false, error: "unavailable" };

  const reviews = data ?? [];
  const ratingCount = reviews.length;
  const average = ratingCount
    ? reviews.reduce((sum, row) => sum + row.rating, 0) / ratingCount
    : null;
  return {
    ok: true,
    reviews,
    average,
    ratingCount,
    pending: reviews.filter((r) => r.testimonial_status === "pending").length,
    approved: reviews.filter((r) => r.testimonial_status === "approved").length,
    rejected: reviews.filter((r) => r.testimonial_status === "rejected").length,
  };
}

const statusSchema = z
  .object({ id: z.number().int().positive(), status: z.enum(["approved", "rejected"]) })
  .strict();

export async function setTestimonialStatus(input: unknown): Promise<{ ok: true } | Failure> {
  const { supabase, profile } = await requireOwnProfile();
  if (profile.status !== "active") return { ok: false, error: "unavailable" };
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { data, error } = await supabase.rpc("set_testimonial_status", {
    p_review_id: parsed.data.id,
    p_status: parsed.data.status,
  });
  if (error || !data) return { ok: false, error: "unavailable" };

  // The notification for this review has done its job — clear it so the bell
  // badge doesn't keep counting a testimonial the trainer already handled.
  await supabase
    .from("trainer_notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("profile_id", profile.id)
    .eq("review_id", parsed.data.id)
    .is("read_at", null);

  // The public profile page is ISR-cached — flush it so approve/reject takes
  // effect immediately instead of serving the stale testimonial for an hour.
  const path = trainerProfilePath(profile);
  revalidatePath(path);
  revalidatePath(`/es${path}`);

  return { ok: true };
}
