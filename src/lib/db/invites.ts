import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { ClaimFormValues, EducationEntry, InviteFormValues } from "@/lib/validation/profile";
import { slugify } from "@/lib/seo/slug";
import type { Database, Json } from "./types";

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

// ---------------------------------------------------------------------------
// Stored draft parsing
// ---------------------------------------------------------------------------
// The invite row stores the invite schema's *output*: empty links are null,
// rates are number|null, id lists are numbers. buildInviteSchema expects the
// raw form input (strings everywhere), so re-parsing the stored draft with it
// rejects every partially-filled invite. This mapper reads the stored shape
// defensively — anything missing or malformed degrades to a blank field.

const str = (v: unknown) => (typeof v === "string" ? v : "");
const strOrNull = (v: unknown) => (typeof v === "string" && v ? v : null);
const numOrNull = (v: unknown) => (typeof v === "number" && v >= 0 ? v : null);
const idList = (v: unknown) =>
  Array.isArray(v) ? v.filter((id): id is number => Number.isInteger(id) && id > 0) : [];
const strList = (v: unknown) =>
  Array.isArray(v) ? v.filter((item): item is string => typeof item === "string") : [];

function parseEducation(value: unknown): EducationEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const { degree, institution, year } = entry as Record<string, unknown>;
    if (typeof degree !== "string" || degree.length < 2) return [];
    return [
      {
        degree,
        institution: typeof institution === "string" ? institution : "",
        year: typeof year === "number" && Number.isInteger(year) ? year : null,
      },
    ];
  });
}

export function parseInviteDraft(value: Json): InviteFormValues {
  const raw = (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<
    string,
    unknown
  >;
  return {
    displayName: str(raw.displayName),
    cityId: typeof raw.cityId === "number" && raw.cityId > 0 ? raw.cityId : 0,
    customLocation: str(raw.customLocation),
    headline: str(raw.headline),
    bio: str(raw.bio),
    categoryId:
      typeof raw.categoryId === "number" && raw.categoryId > 0 ? raw.categoryId : undefined,
    modalityIds: idList(raw.modalityIds),
    specialtyIds: idList(raw.specialtyIds),
    sessionTypeIds: idList(raw.sessionTypeIds),
    amenityIds: idList(raw.amenityIds),
    equipmentIds: idList(raw.equipmentIds),
    rateMin: numOrNull(raw.rateMin),
    rateMax: numOrNull(raw.rateMax),
    currency: "USD",
    trialSession: raw.trialSession === true,
    openingHours: str(raw.openingHours),
    instagramUrl: strOrNull(raw.instagramUrl),
    tiktokUrl: strOrNull(raw.tiktokUrl),
    facebookUrl: strOrNull(raw.facebookUrl),
    youtubeUrl: strOrNull(raw.youtubeUrl),
    linkedinUrl: strOrNull(raw.linkedinUrl),
    websiteUrl: strOrNull(raw.websiteUrl),
    whatsapp: strOrNull(raw.whatsapp),
    phone: strOrNull(raw.phone),
    languages: strList(raw.languages).slice(0, 10),
    education: parseEducation(raw.education).slice(0, 12),
  };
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

  return {
    token: data.token,
    email: data.email,
    tier: data.tier,
    draft: parseInviteDraft(data.profile),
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

  // Invites default to personal trainers; the draft may pick 'gym'.
  const { data: category } = await admin
    .from("categories")
    .select("id, slug")
    .eq(draft.categoryId ? "id" : "slug", draft.categoryId ?? "personal-trainer")
    .maybeSingle();
  if (!category) throw new Error("invite category missing");
  const isGym = category.slug === "gym";

  const { avatarUrl, photoPaths } = await moveInviteStorage(admin, invite, user.id);

  const { error: profileError } = await admin.from("profiles").insert({
    id: user.id,
    slug: slugify(displayName) || "trainer",
    display_name: displayName,
    category_id: category.id,
    opening_hours: isGym ? draft.openingHours || null : null,
    headline: draft.headline || null,
    bio: draft.bio || null,
    city_id: cityId > 0 ? cityId : null,
    custom_location: isGym ? customLocation || null : cityId > 0 ? null : customLocation || null,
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
    trial_session: isGym ? false : draft.trialSession,
    languages: draft.languages,
    education: draft.education,
    avatar_url: avatarUrl,
    tier: invite.tier,
    status: "active",
  });
  if (profileError) throw profileError;

  const taxonomyInserts = await Promise.all([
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
