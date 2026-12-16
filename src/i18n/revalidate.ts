import { revalidatePath } from "next/cache";
import { routing } from "./routing";

/**
 * Revalidates a route under `app/[locale]/...` for every configured locale,
 * plus the unprefixed default-locale URL. With `localePrefix: "as-needed"`,
 * prerendered English routes are keyed under `/en/...`, while on-demand
 * rewritten requests may also be tagged under the unprefixed path.
 */
export function revalidateLocalizedPath(path: string) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const suffix = normalized === "/" ? "" : normalized;
  revalidatePath(normalized);
  for (const locale of routing.locales) {
    revalidatePath(`/${locale}${suffix}`);
  }
}
