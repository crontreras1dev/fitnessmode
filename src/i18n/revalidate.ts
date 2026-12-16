import { revalidatePath } from "next/cache";
import { routing } from "./routing";

/**
 * Revalidates a route under `app/[locale]/...` for every configured locale.
 * With `localePrefix: "as-needed"`, middleware rewrites unprefixed English URLs
 * to `/en/...`, so Next.js caches them under `/en/...` rather than `/...`.
 */
export function revalidateLocalizedPath(path: string) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const suffix = normalized === "/" ? "" : normalized;
  for (const locale of routing.locales) {
    revalidatePath(`/${locale}${suffix}`);
  }
}
