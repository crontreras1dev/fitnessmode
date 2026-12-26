import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { SearchFilters } from "@/lib/validation/search";
import type { EducationEntry } from "@/lib/validation/profile";
import { galleryPhotoUrl } from "@/lib/gallery";
import type { Database, Json, Tables } from "./types";

type Client = SupabaseClient<Database>;

export type Term = { id: number; slug: string; name: string };
export type City = Pick<
  Tables<"cities">,
  "id" | "slug" | "name" | "region" | "country_code" | "latitude" | "longitude" | "is_published"
>;
export type ProfileTier = Database["public"]["Enums"]["profile_tier"];

const CITY_COLUMNS = "id, slug, name, region, country_code, latitude, longitude, is_published";

const TRAINER_SELECT =
  "id, slug, display_name, headline, bio, avatar_url, rate_min, rate_max, currency, tier, trial_session, instagram_url, tiktok_url, facebook_url, youtube_url, linkedin_url, website_url, updated_at, created_at, custom_location, opening_hours, languages, education, city:cities(id, slug, name), category:categories(id, slug, name), profile_modalities(modalities(id, slug, name)), profile_specialties(specialties(id, slug, name)), profile_session_types(session_types(id, slug, name)), profile_amenities(amenities(id, slug, name)), profile_equipment(equipment(id, slug, name)), profile_photos(id, path, sort_order)";

function parseEducation(value: Json): EducationEntry[] {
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

export const PAGE_SIZE = 24;

function notNull<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

function mapTrainer(row: TrainerRow) {
  return {
    id: row.id,
    slug: row.slug,
    displayName: row.display_name,
    headline: row.headline,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    rateMin: row.rate_min,
    rateMax: row.rate_max,
    currency: row.currency,
    tier: row.tier,
    trialSession: row.trial_session,
    instagramUrl: row.instagram_url,
    tiktokUrl: row.tiktok_url,
    facebookUrl: row.facebook_url,
    youtubeUrl: row.youtube_url,
    linkedinUrl: row.linkedin_url,
    websiteUrl: row.website_url,
    updatedAt: row.updated_at,
    createdAt: row.created_at,
    ratingAvg: null as number | null,
    ratingCount: 0,
    city: row.city,
    customLocation: row.custom_location,
    openingHours: row.opening_hours,
    languages: row.languages,
    education: parseEducation(row.education),
    category: row.category,
    modalities: row.profile_modalities.map((item) => item.modalities).filter(notNull),
    specialties: row.profile_specialties.map((item) => item.specialties).filter(notNull),
    sessionTypes: row.profile_session_types.map((item) => item.session_types).filter(notNull),
    amenities: row.profile_amenities.map((item) => item.amenities).filter(notNull),
    equipment: row.profile_equipment.map((item) => item.equipment).filter(notNull),
    photos: row.profile_photos
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
      .map((photo) => ({ id: photo.id, url: galleryPhotoUrl(photo.path) })),
  };
}

function trainerQuery(client: Client) {
  return client.from("profiles").select(TRAINER_SELECT).eq("status", "active");
}

type TrainerRow = NonNullable<Awaited<ReturnType<typeof trainerQuery>>["data"]>[number];
export type Trainer = ReturnType<typeof mapTrainer>;

/** Fills ratingAvg/ratingCount on mapped trainers with one batched query to the
 * trainer_rating_summary view — avoids a per-card N+1 in listing grids. */
async function attachRatings(client: Client, trainers: Trainer[]): Promise<Trainer[]> {
  if (!trainers.length) return trainers;
  const { data } = await client
    .from("trainer_rating_summary")
    .select("profile_id, rating_avg, rating_count")
    .in(
      "profile_id",
      trainers.map((trainer) => trainer.id),
    );
  const byId = new Map((data ?? []).map((row) => [row.profile_id, row]));
  for (const trainer of trainers) {
    const summary = byId.get(trainer.id);
    trainer.ratingAvg = summary?.rating_avg ?? null;
    trainer.ratingCount = summary?.rating_count ?? 0;
  }
  return trainers;
}

export type Taxonomy = {
  categories: Term[];
  modalities: Term[];
  specialties: Term[];
  sessionTypes: Term[];
  amenities: Term[];
  equipment: Term[];
};

const EMPTY_TAXONOMY: Taxonomy = {
  categories: [],
  modalities: [],
  specialties: [],
  sessionTypes: [],
  amenities: [],
  equipment: [],
};

// Lookup tables are seed/admin data with no in-app mutation path, so they are
// shared across requests via unstable_cache (matches the pages' revalidate=3600).
const fetchTaxonomy = unstable_cache(
  async (): Promise<Taxonomy> => {
    const client = createPublicClient();
    if (!client) return EMPTY_TAXONOMY;
    const [categories, modalities, specialties, sessionTypes, amenities, equipment] =
      await Promise.all([
        // Categories are the profile kinds now — a stale DB must not leak
        // anything beyond the two valid ones.
        client
          .from("categories")
          .select("id, slug, name")
          .in("slug", ["personal-trainer", "gym"])
          .order("sort_order"),
        client.from("modalities").select("id, slug, name").order("sort_order"),
        client.from("specialties").select("id, slug, name").order("sort_order"),
        client.from("session_types").select("id, slug, name").order("sort_order"),
        client.from("amenities").select("id, slug, name").order("sort_order"),
        client.from("equipment").select("id, slug, name").order("sort_order"),
      ]);
    return {
      categories: (categories.data ?? []) as Term[],
      modalities: (modalities.data ?? []) as Term[],
      specialties: (specialties.data ?? []) as Term[],
      sessionTypes: (sessionTypes.data ?? []) as Term[],
      amenities: (amenities.data ?? []) as Term[],
      equipment: (equipment.data ?? []) as Term[],
    };
  },
  ["taxonomy"],
  { revalidate: 3600, tags: ["taxonomy"] },
);

export async function getTaxonomy(): Promise<Taxonomy> {
  if (!isSupabaseConfigured) return EMPTY_TAXONOMY;
  return fetchTaxonomy();
}

const fetchCities = unstable_cache(
  async (publishedOnly: boolean): Promise<City[]> => {
    const client = createPublicClient();
    if (!client) return [];
    let query = client.from("cities").select(CITY_COLUMNS).order("name");
    if (publishedOnly) query = query.eq("is_published", true);
    const { data } = await query;
    return data ?? [];
  },
  ["cities"],
  { revalidate: 3600, tags: ["cities"] },
);

export async function getCities({ publishedOnly = false } = {}): Promise<City[]> {
  if (!isSupabaseConfigured) return [];
  return fetchCities(publishedOnly);
}

const fetchCitiesWithTrainers = unstable_cache(
  async (): Promise<City[]> => {
    const client = createPublicClient();
    if (!client) return [];
    const { data } = await client
      .from("profiles")
      .select(`city:cities(${CITY_COLUMNS})`)
      .eq("status", "active")
      .not("city_id", "is", null);
    const byId = new Map<number, City>();
    for (const row of data ?? []) {
      const city = row.city as unknown as City | null;
      if (city && !byId.has(city.id)) byId.set(city.id, city);
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  },
  ["cities-with-trainers"],
  { revalidate: 3600, tags: ["cities"] },
);

/** Cities that have at least one active trainer — what the search filter offers. */
export async function getCitiesWithTrainers(): Promise<City[]> {
  if (!isSupabaseConfigured) return [];
  return fetchCitiesWithTrainers();
}

const fetchCityBySlug = unstable_cache(
  async (slug: string): Promise<City | null> => {
    const client = createPublicClient();
    if (!client) return null;
    const { data } = await client
      .from("cities")
      .select(CITY_COLUMNS)
      .eq("slug", slug)
      .maybeSingle();
    return data;
  },
  ["city-by-slug"],
  { revalidate: 3600, tags: ["cities"] },
);

export const getCityBySlug = cache(async (slug: string): Promise<City | null> => {
  if (!isSupabaseConfigured) return null;
  return fetchCityBySlug(slug);
});

export async function getTrainersByCity(cityId: number, limit = 100) {
  const client = createPublicClient();
  if (!client) return [];
  const { data } = await trainerQuery(client)
    .eq("city_id", cityId)
    .order("tier", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  return attachRatings(client, (data ?? []).map(mapTrainer));
}

export async function getFeaturedTrainers(limit = 24) {
  const client = createPublicClient();
  if (!client) return [];
  const { data } = await trainerQuery(client)
    .order("tier", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  return attachRatings(client, (data ?? []).map(mapTrainer));
}

export async function getTrainersBySlugs(slugs: string[]) {
  const client = createPublicClient();
  if (!client || !slugs.length) return [];
  const { data } = await trainerQuery(client).in("slug", slugs);
  const trainers = await attachRatings(client, (data ?? []).map(mapTrainer));
  const bySlug = new Map(trainers.map((trainer) => [trainer.slug, trainer]));
  return slugs.map((slug) => bySlug.get(slug)).filter(notNull);
}

export const getTrainerBySlug = cache(async (slug: string) => {
  const client = createPublicClient();
  if (!client) return null;
  const { data } = await trainerQuery(client).eq("slug", slug).maybeSingle();
  return data ? (await attachRatings(client, [mapTrainer(data)]))[0] : null;
});

export const getTrainerById = cache(async (id: string) => {
  const client = createPublicClient();
  if (!client) return null;
  const { data } = await trainerQuery(client).eq("id", id).maybeSingle();
  return data ? (await attachRatings(client, [mapTrainer(data)]))[0] : null;
});

export type PublicReview = {
  id: number;
  rating: number;
  reviewerName: string | null;
  testimonial: string | null;
  createdAt: string;
};

/** Every rating counts immediately; testimonial text is null until the trainer
 * approves it (enforced by the trainer_public_reviews view). */
export async function getTrainerReviews(profileId: string) {
  const client = createPublicClient();
  if (!client) return { reviews: [] as PublicReview[], average: null as number | null, count: 0 };
  const { data } = await client
    .from("trainer_public_reviews")
    .select("id, rating, reviewer_name, testimonial_text, created_at")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .limit(50);
  const rows = data ?? [];
  const reviews = rows
    .filter((row) => row.id !== null && row.rating !== null && row.created_at !== null)
    .map((row) => ({
      id: row.id!,
      rating: row.rating!,
      reviewerName: row.reviewer_name,
      testimonial: row.testimonial_text,
      createdAt: row.created_at!,
    }));
  const count = reviews.length;
  const average = count ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : null;
  return { reviews, average, count };
}

/** Trainers to suggest below a profile: same city first (or other remote
 * profiles for remote trainers), falling back to any active profiles. */
export async function getSuggestedTrainers(trainer: Trainer, limit = 6): Promise<Trainer[]> {
  const client = createPublicClient();
  if (!client) return [];

  const query = (cityId?: number | null) => {
    let q = trainerQuery(client).neq("id", trainer.id);
    if (cityId !== undefined) {
      q = cityId === null ? q.is("city_id", null) : q.eq("city_id", cityId);
    }
    return q
      .order("tier", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);
  };
  const run = async (q: ReturnType<typeof query>) =>
    attachRatings(client, ((await q).data ?? []).map(mapTrainer));

  const sameArea = await run(query(trainer.city ? trainer.city.id : null));
  return sameArea.length ? sameArea : run(query());
}

/** WhatsApp / phone are only returned by the DB for active pro-tier profiles. */
export async function getTrainerContact(profileId: string) {
  const client = createPublicClient();
  if (!client) return null;
  const { data } = await client.rpc("get_profile_contact", { p_profile_id: profileId });
  return data?.[0] ?? null;
}

export async function searchTrainers(filters: SearchFilters) {
  const client = createPublicClient();
  if (!client) return { trainers: [] as Trainer[], total: 0, page: 1 };
  const page = filters.page ?? 1;
  const { data: matches, error } = await client.rpc("search_profiles", {
    p_city: filters.city,
    p_category: filters.category,
    p_modality: filters.modality,
    p_specialty: filters.specialty,
    p_rate_min: filters.min,
    p_rate_max: filters.max,
    p_query: filters.q,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
    p_sort: filters.sort,
    p_session_type: filters.sessionType,
  });
  if (error || !matches?.length) return { trainers: [] as Trainer[], total: 0, page };

  const ids = matches.map((match) => match.id);
  const { data } = await trainerQuery(client).in("id", ids);
  const trainers = await attachRatings(client, (data ?? []).map(mapTrainer));
  const byId = new Map(trainers.map((trainer) => [trainer.id, trainer]));
  return {
    trainers: ids.map((id) => byId.get(id)).filter(notNull),
    total: Number(matches[0].total_count),
    page,
  };
}

export async function getSitemapEntries() {
  const client = createPublicClient();
  if (!client) return { cities: [], profiles: [] };
  const [cities, profiles] = await Promise.all([
    client.from("cities").select("slug, created_at").eq("is_published", true),
    client
      .from("profiles")
      .select("slug, updated_at, city:cities(slug)")
      .eq("status", "active")
      .limit(50000),
  ]);
  return { cities: cities.data ?? [], profiles: profiles.data ?? [] };
}
