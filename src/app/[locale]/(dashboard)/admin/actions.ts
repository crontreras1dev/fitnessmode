"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { revalidateLocalizedPath } from "@/i18n/revalidate";
import { requireAdmin } from "@/lib/admin";
import { sendEmail } from "@/lib/email/send";
import { statusEmail } from "@/lib/email/templates";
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
    .select("id, slug, display_name, city:cities(slug)")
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

  // Email is best-effort: a missing auth user or Resend error never fails the action.
  const { data: authData } = await admin.auth.admin.getUserById(profileId);
  if (authData.user?.email) {
    const locale = await getLocale();
    const te = await getTranslations({ locale, namespace: "emails" });
    const mail = statusEmail(te, profile.display_name, status, trimmed);
    await sendEmail({ to: authData.user.email, locale, ...mail });
  }

  revalidateLocalizedPath(trainerProfilePath(profile));
  if (profile.city) revalidateLocalizedPath(`/directory/${profile.city.slug}`);
  revalidateLocalizedPath("/");
  revalidateLocalizedPath("/admin");
  return { ok: true };
}
