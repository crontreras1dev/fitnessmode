"use server";

import { getLocale, getTranslations } from "next-intl/server";
import { getPathname, redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { claimInvite, getClaimableInvite, isInviteToken } from "@/lib/db/invites";
import { sendEmail } from "@/lib/email/send";
import { giftClaimedEmail } from "@/lib/email/templates";
import { absoluteUrl } from "@/lib/seo/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { buildClaimSchema, buildEmailSchema, type ClaimFormInput } from "@/lib/validation/profile";

export type ClaimLinkResult = { ok: true; email: string } | { ok: false; error: string };

/** Sends the magic link that lands back on this claim page. */
export async function sendClaimLink(token: string, rawEmail: string): Promise<ClaimLinkResult> {
  const [t, tv, locale] = await Promise.all([
    getTranslations("errors"),
    getTranslations("validation"),
    getLocale(),
  ]);
  if (!isInviteToken(token)) return { ok: false, error: t("profileNotFound") };

  const email = buildEmailSchema(tv).safeParse(rawEmail);
  if (!email.success) return { ok: false, error: t("validEmail") };

  const next = getPathname({ href: `/claim/${token}`, locale: locale as Locale });
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: {
      // New trainers need an auth user created; existing ones just sign in.
      emailRedirectTo: absoluteUrl(`/auth/callback?next=${encodeURIComponent(next)}`),
    },
  });
  if (error) return { ok: false, error: t("sendLinkFailed") };
  return { ok: true, email: email.data };
}

export type ClaimResult = { ok: true } | { ok: false; error: string };

/** Turns the invite draft into the signed-in user's real profile. */
export async function claimInviteAction(
  token: string,
  basics: ClaimFormInput,
): Promise<ClaimResult> {
  const [t, tv, locale] = await Promise.all([
    getTranslations("errors"),
    getTranslations("validation"),
    getLocale(),
  ]);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: t("sessionExpired") };

  const admin = createAdminClient();
  if (!admin) return { ok: false, error: t("saveProfile") };

  const invite = await getClaimableInvite(admin, token);
  if (!invite) return { ok: false, error: t("profileNotFound") };

  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (existing) return { ok: false, error: t("profileAlreadyExists") };

  // Whatever the draft already has stays; the claim form only supplies the
  // required basics the admin left blank.
  const parsed = buildClaimSchema(tv).safeParse({
    displayName: basics.displayName || invite.draft.displayName,
    cityId: basics.cityId || invite.draft.cityId,
    customLocation: basics.customLocation || invite.draft.customLocation,
  });
  if (!parsed.success) return { ok: false, error: t("reviewFields") };

  try {
    await claimInvite(admin, user, invite, parsed.data);
  } catch (e) {
    console.error("claimInvite failed", { token, userId: user.id, error: e });
    return { ok: false, error: t("saveProfile") };
  }

  if (user.email) {
    const te = await getTranslations({ locale, namespace: "emails" });
    const mail = giftClaimedEmail(te, parsed.data.displayName);
    await sendEmail({ to: user.email, locale, ...mail });
  }

  return redirect({ href: "/dashboard?welcome=1", locale: locale as Locale });
}
