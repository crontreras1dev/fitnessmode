"use server";

import { getTranslations } from "next-intl/server";
import { revalidateLocalizedPath } from "@/i18n/revalidate";
import { requireAdmin } from "@/lib/admin";
import type { Database } from "@/lib/db/types";
import { trainerProfilePath } from "@/lib/seo/site";

type ProfileStatus = Database["public"]["Enums"]["profile_status"];
const ALLOWED: ProfileStatus[] = ["pending", "active", "suspended"];

export async function setProfileStatus(
  profileId: string,
  status: ProfileStatus,
  note?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const t = await getTranslations("errors");
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: t("notAuthorized") };
  if (!ALLOWED.includes(status)) return { ok: false, error: t("invalidStatus") };

  const trimmed = note?.trim() ?? "";
  if (status === "suspended" && !trimmed) {
    return { ok: false, error: t("noteRequired") };
  }

  const { admin } = ctx;
  const { data: profile } = await admin
    .from("profiles")
    .select("id, slug, city:cities(slug)")
    .eq("id", profileId)
    .single();
  if (!profile) return { ok: false, error: t("profileNotFound") };

  const { error } = await admin
    .from("profiles")
    .update({
      status,
      moderation_note: status === "active" ? null : trimmed || null,
    })
    .eq("id", profileId);
  if (error) return { ok: false, error: t("saveStatus") };

  revalidateLocalizedPath(trainerProfilePath(profile));
  if (profile.city) revalidateLocalizedPath(`/trainers/${profile.city.slug}`);
  revalidateLocalizedPath("/");
  revalidateLocalizedPath("/admin");
  return { ok: true };
}
