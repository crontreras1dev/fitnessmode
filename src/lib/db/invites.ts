import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import type { ClaimFormValues, InviteFormValues } from "@/lib/validation/profile";
import { buildInviteSchema } from "@/lib/validation/profile";
import { slugify } from "@/lib/seo/slug";
import type { Database } from "./types";

type Client = SupabaseClient<Database>;

export type InviteRow = Database["public"]["Tables"]["profile_invites"]["Row"];

export type ClaimInvite = {
  token: string;
  email: string | null;
  tier: Database["public"]["Enums"]["profile_tier"];
  draft: InviteFormValues;
  avatarPath: string | null;
  photoPaths: string[];
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isInviteToken(value: string) {
  return UUID_RE.test(value);
}

/** Reads an unclaimed, unexpired invite. Anything else (bad token, claimed,
 * expired, unparseable draft, missing row) returns null — callers render the
 * same "invalid" state so tokens aren't enumerable. */
export async function getClaimableInvite(
  admin: Client,
  token: string,
): Promise<ClaimInvite | null> {
  if (!isInviteToken(token)) return null;
  const { data } = await admin
    .from("profile_invites")
    .select("token, email, tier, profile, avatar_path, photo_paths, claimed_at, expires_at")
    .eq("token", token)
    .maybeSingle();
  if (!data || data.claimed_at || new Date(data.expires_at).getTime() < Date.now()) return null;

  // The draft shape is validated at write time; re-parse defensively so old or
  // hand-edited rows degrade to an empty draft instead of crashing the claim.
  const tv = await getTranslations({ locale: routing.defaultLocale, namespace: "validation" });
  const parsed = buildInviteSchema(tv).safeParse(data.profile);
  if (!parsed.success) return null;

  return {
    token: data.token,
    email: data.email,
    tier: data.tier,
    draft: parsed.data,
    avatarPath: data.avatar_path,
    photoPaths: data.photo_paths ?? [],
  };
}

/**
 * Moves an invite's storage objects (avatars/invites/<token>/...,
 * gallery/invites/<token>/...) under the new owner's folder. Returns the
 * final avatar URL and gallery paths; missing objects are skipped so a
 * partially-uploaded draft still claims cleanly.
 */
async function moveInviteStorage(admin: Client, invite: ClaimInvite, userId: string) {
  let avatarUrl: string | null = null;
  if (invite.avatarPath) {
    const target = `${userId}/avatar`;
    const { error } = await admin.storage.from("avatars").copy(invite.avatarPath, target);
    if (!error) {
      const { data } = admin.storage.from("avatars").getPublicUrl(target);
      avatarUrl = `${data.publicUrl}?v=${Date.now()}`;
    }
  }

  const photoPaths: string[] = [];
  for (const [index, path] of invite.photoPaths.entries()) {
    const target = `${userId}/${crypto.randomUUID()}`;
    const { error } = await admin.storage.from("gallery").copy(path, target);
    if (!error) photoPaths[index] = target;
  }

  // Best-effort cleanup of the invite copies; orphans are harmless.
  if (invite.avatarPath) {
    await admin.storage.from("avatars").remove([invite.avatarPath]);
  }
  if (invite.photoPaths.length) {
    await admin.storage.from("gallery").remove(invite.photoPaths);
  }
  return { avatarUrl, photoPaths: photoPaths.filter(Boolean) };
}

/**
 * Materializes the draft into a real profile owned by `user`. Runs on the
 * service role: inserts status/tier directly (self-serve signups can only
 * create pending/free rows) and bypasses storage RLS.
 */
export async function claimInvite(
  admin: Client,
  user: User,
  invite: ClaimInvite,
  basics: ClaimFormValues,
) {
  const draft = invite.draft;
  const cityId = basics.cityId > 0 ? basics.cityId : draft.cityId;
  const customLocation = basics.cityId > 0 ? "" : basics.customLocation || draft.customLocation;
  const displayName = basics.displayName || draft.displayName;

  const { avatarUrl, photoPaths } = await moveInviteStorage(admin, invite, user.id);

  const { error: profileError } = await admin.from("profiles").insert({
    id: user.id,
    slug: slugify(displayName) || "trainer",
    display_name: displayName,
    headline: draft.headline || null,
    bio: draft.bio || null,
    city_id: cityId > 0 ? cityId : null,
    custom_location: cityId > 0 ? null : customLocation || null,
    instagram_url: draft.instagramUrl,
    tiktok_url: draft.tiktokUrl,
    facebook_url: draft.facebookUrl,
    youtube_url: draft.youtubeUrl,
    linkedin_url: draft.linkedinUrl,
    website_url: draft.websiteUrl,
    whatsapp: draft.whatsapp,
    phone: draft.phone,
    rate_min: draft.rateMin,
    rate_max: draft.rateMax,
    currency: draft.currency,
    trial_session: draft.trialSession,
    languages: draft.languages,
    education: draft.education,
    avatar_url: avatarUrl,
    tier: invite.tier,
    status: "active",
  });
  if (profileError) throw profileError;

  const taxonomyInserts = await Promise.all([
    draft.categoryIds.length
      ? admin
          .from("profile_categories")
          .insert(draft.categoryIds.map((category_id) => ({ profile_id: user.id, category_id })))
      : Promise.resolve({ error: null }),
    draft.modalityIds.length
      ? admin
          .from("profile_modalities")
          .insert(draft.modalityIds.map((modality_id) => ({ profile_id: user.id, modality_id })))
      : Promise.resolve({ error: null }),
    draft.specialtyIds.length
      ? admin
          .from("profile_specialties")
          .insert(draft.specialtyIds.map((specialty_id) => ({ profile_id: user.id, specialty_id })))
      : Promise.resolve({ error: null }),
    draft.sessionTypeIds.length
      ? admin.from("profile_session_types").insert(
          draft.sessionTypeIds.map((session_type_id) => ({
            profile_id: user.id,
            session_type_id,
          })),
        )
      : Promise.resolve({ error: null }),
    draft.amenityIds.length
      ? admin
          .from("profile_amenities")
          .insert(draft.amenityIds.map((amenity_id) => ({ profile_id: user.id, amenity_id })))
      : Promise.resolve({ error: null }),
    draft.equipmentIds.length
      ? admin
          .from("profile_equipment")
          .insert(draft.equipmentIds.map((equipment_id) => ({ profile_id: user.id, equipment_id })))
      : Promise.resolve({ error: null }),
  ]);
  const taxonomyError = taxonomyInserts.find((result) => result.error)?.error;
  if (taxonomyError) throw taxonomyError;

  if (photoPaths.length) {
    const { error } = await admin.from("profile_photos").insert(
      photoPaths.map((path, index) => ({
        profile_id: user.id,
        path,
        sort_order: index,
      })),
    );
    if (error) throw error;
  }

  const { error: claimError } = await admin
    .from("profile_invites")
    .update({ claimed_by: user.id, claimed_at: new Date().toISOString() })
    .eq("token", invite.token)
    .is("claimed_at", null);
  if (claimError) throw claimError;
}
export type { ClaimFormValues };
