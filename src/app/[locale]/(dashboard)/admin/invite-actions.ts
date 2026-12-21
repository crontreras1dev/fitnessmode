"use server";

import { getTranslations } from "next-intl/server";
import { revalidateLocalizedPath } from "@/i18n/revalidate";
import { requireAdmin } from "@/lib/admin";
import { isInviteToken } from "@/lib/db/invites";
import type { Database } from "@/lib/db/types";
import { absoluteUrl } from "@/lib/seo/site";
import {
  buildEmailSchema,
  buildInviteSchema,
  type InviteFormInput,
} from "@/lib/validation/profile";

export type InviteResult =
  { ok: true; token: string; claimUrl: string } | { ok: false; error: string };

type Tier = Database["public"]["Enums"]["profile_tier"];
const TIERS: Tier[] = ["free", "pro"];

/** Creates (or updates, when `token` is given) a gifted-profile draft. */
export async function saveInvite(
  input: InviteFormInput,
  email?: string,
  tier: Tier = "pro",
  token?: string,
): Promise<InviteResult> {
  const [t, tv] = await Promise.all([getTranslations("errors"), getTranslations("validation")]);
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: t("notAuthorized") };

  const parsed = buildInviteSchema(tv).safeParse(input);
  if (!parsed.success) return { ok: false, error: t("reviewFields") };

  let cleanEmail: string | null = null;
  if (email?.trim()) {
    const check = buildEmailSchema(tv).safeParse(email);
    if (!check.success) return { ok: false, error: t("validEmail") };
    cleanEmail = check.data;
  }

  const { admin, user } = ctx;
  const row = {
    profile: parsed.data,
    email: cleanEmail,
    tier: TIERS.includes(tier) ? tier : "pro",
  };

  if (token) {
    if (!isInviteToken(token)) return { ok: false, error: t("profileNotFound") };
    const { error } = await admin
      .from("profile_invites")
      .update(row)
      .eq("token", token)
      .is("claimed_at", null);
    if (error) return { ok: false, error: t("saveProfile") };
    revalidateLocalizedPath("/admin");
    return { ok: true, token, claimUrl: absoluteUrl(`/claim/${token}`) };
  }

  const { data, error } = await admin
    .from("profile_invites")
    .insert({ ...row, invited_by: user.id })
    .select("token")
    .single();
  if (error || !data) return { ok: false, error: t("saveProfile") };

  revalidateLocalizedPath("/admin");
  return { ok: true, token: data.token, claimUrl: absoluteUrl(`/claim/${data.token}`) };
}

const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const MAX_PHOTOS = 8;
const MAX_PHOTO_SIZE = 8 * 1024 * 1024;

async function getDraftInvite(token: string) {
  const ctx = await requireAdmin();
  if (!ctx) return null;
  if (!isInviteToken(token)) return null;
  const { data } = await ctx.admin
    .from("profile_invites")
    .select("token, avatar_path, photo_paths, claimed_at")
    .eq("token", token)
    .maybeSingle();
  if (!data || data.claimed_at) return null;
  return { invite: data, admin: ctx.admin };
}

export type PhotoResult = { ok: true; path: string } | { ok: false; error: string };

export async function uploadInviteAvatar(token: string, formData: FormData): Promise<PhotoResult> {
  const t = await getTranslations("errors");
  const found = await getDraftInvite(token);
  if (!found) return { ok: false, error: t("notAuthorized") };

  const file = formData.get("file");
  if (!(file instanceof File) || !AVATAR_TYPES.includes(file.type) || file.size > MAX_AVATAR_SIZE) {
    return { ok: false, error: t("savePhoto") };
  }

  const path = `invites/${token}/avatar`;
  const { error } = await found.admin.storage
    .from("avatars")
    .upload(path, file, { cacheControl: "3600", contentType: file.type, upsert: true });
  if (error) return { ok: false, error: t("savePhoto") };

  await found.admin.from("profile_invites").update({ avatar_path: path }).eq("token", token);
  return { ok: true, path };
}

export async function removeInviteAvatar(token: string): Promise<PhotoResult> {
  const t = await getTranslations("errors");
  const found = await getDraftInvite(token);
  if (!found || !found.invite.avatar_path) return { ok: false, error: t("removePhoto") };

  await found.admin.storage.from("avatars").remove([found.invite.avatar_path]);
  await found.admin.from("profile_invites").update({ avatar_path: null }).eq("token", token);
  return { ok: true, path: "" };
}

export async function uploadInvitePhoto(token: string, formData: FormData): Promise<PhotoResult> {
  const t = await getTranslations("errors");
  const found = await getDraftInvite(token);
  if (!found) return { ok: false, error: t("notAuthorized") };
  if (found.invite.photo_paths.length >= MAX_PHOTOS) {
    return { ok: false, error: t("tooManyPhotos", { max: MAX_PHOTOS }) };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || !AVATAR_TYPES.includes(file.type) || file.size > MAX_PHOTO_SIZE) {
    return { ok: false, error: t("savePhoto") };
  }

  const path = `invites/${token}/${crypto.randomUUID()}`;
  const { error } = await found.admin.storage
    .from("gallery")
    .upload(path, file, { cacheControl: "3600", contentType: file.type });
  if (error) return { ok: false, error: t("savePhoto") };

  const { error: updateError } = await found.admin
    .from("profile_invites")
    .update({ photo_paths: [...found.invite.photo_paths, path] })
    .eq("token", token);
  if (updateError) {
    await found.admin.storage.from("gallery").remove([path]);
    return { ok: false, error: t("savePhoto") };
  }
  return { ok: true, path };
}

export async function removeInvitePhoto(token: string, path: string): Promise<PhotoResult> {
  const t = await getTranslations("errors");
  const found = await getDraftInvite(token);
  if (!found || !found.invite.photo_paths.includes(path)) {
    return { ok: false, error: t("photoNotFound") };
  }

  await found.admin.storage.from("gallery").remove([path]);
  await found.admin
    .from("profile_invites")
    .update({ photo_paths: found.invite.photo_paths.filter((item) => item !== path) })
    .eq("token", token);
  return { ok: true, path };
}

export async function deleteInvite(token: string) {
  const t = await getTranslations("errors");
  const ctx = await requireAdmin();
  if (!ctx || !isInviteToken(token)) return { ok: false, error: t("notAuthorized") };

  const { data } = await ctx.admin
    .from("profile_invites")
    .select("avatar_path, photo_paths")
    .eq("token", token)
    .maybeSingle();
  if (data) {
    if (data.avatar_path) {
      await ctx.admin.storage.from("avatars").remove([data.avatar_path]);
    }
    if (data.photo_paths?.length) {
      await ctx.admin.storage.from("gallery").remove(data.photo_paths);
    }
    await ctx.admin.from("profile_invites").delete().eq("token", token);
  }
  revalidateLocalizedPath("/admin");
  return { ok: true as const };
}
