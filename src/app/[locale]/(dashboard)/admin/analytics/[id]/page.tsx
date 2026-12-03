import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import { getAdminAnalytics } from "@/lib/analytics/admin";
import { analyticsDays } from "@/lib/analytics/summary";
import { Link } from "@/i18n/navigation";
import { AnalyticsPanel } from "@/components/admin/analytics-panel";

export const metadata = { title: "Trainer analytics", robots: { index: false, follow: false } };

export default async function TrainerAnalytics({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ days?: string | string[] }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const ctx = await requireAdmin();
  if (!ctx || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const { data: profile, error } = await ctx.admin
    .from("profiles")
    .select("display_name")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not load trainer");
  if (!profile) notFound();
  const days = analyticsDays((await searchParams).days);
  const stats = await getAdminAnalytics(days, id);
  if (!stats) notFound();
  const t = await getTranslations("adminAnalytics");
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin" className="text-brand underline">
        {t("back")}
      </Link>
      <h1 className="text-2xl font-semibold">{t("trainer", { name: profile.display_name })}</h1>
      <AnalyticsPanel stats={stats} days={days} path={`/admin/analytics/${id}`} />
    </div>
  );
}
