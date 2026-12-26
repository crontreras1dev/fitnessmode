import { permanentRedirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

/** /trainers moved to /directory when gyms joined the directory. */
export default async function LegacyProfilePage({
  params,
}: {
  params: Promise<{ locale: string; city: string; slug: string }>;
}) {
  const { locale, city, slug } = await params;
  permanentRedirect({ href: `/directory/${city}/${slug}`, locale: locale as Locale });
}
