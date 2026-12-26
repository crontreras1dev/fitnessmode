import { permanentRedirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

/** /for-trainers moved to /for-pros when gyms joined the directory. */
export default async function LegacyForTrainersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  permanentRedirect({ href: "/for-pros", locale: locale as Locale });
}
