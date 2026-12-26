import { permanentRedirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

/** /trainers moved to /directory when gyms joined the directory. */
export default async function LegacyCityPage({
  params,
}: {
  params: Promise<{ locale: string; city: string }>;
}) {
  const { locale, city } = await params;
  permanentRedirect({ href: `/directory/${city}`, locale: locale as Locale });
}
