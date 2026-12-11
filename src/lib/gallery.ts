import { supabaseUrl } from "@/lib/supabase/env";

/** Public URL for an object in a public storage bucket. */
export function storagePublicUrl(bucket: "avatars" | "gallery", path: string) {
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;
}

/** Public URL for an object in the 'gallery' storage bucket. */
export function galleryPhotoUrl(path: string) {
  return storagePublicUrl("gallery", path);
}
