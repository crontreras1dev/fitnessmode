import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { DailyViewsChart } from "@/components/dashboard/daily-views-chart";
import { getStats, requireOwnProfile } from "../data";
import { StatusGate } from "../status-gate";

const TARGET_LABELS: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  website: "Website",
  whatsapp: "WhatsApp",
  phone: "Phone",
};

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  return { title: t("statsMetaTitle"), robots: { index: false } };
}

export default async function DashboardStatsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("stats");
  const { profile } = await requireOwnProfile();
  if (profile.status !== "active") {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <StatusGate status={profile.status} />
      </div>
    );
  }
  const stats = await getStats(30);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-text-muted text-sm">{t("profileViews")}</p>
          <p className="mt-1 text-3xl font-semibold">{stats.totalViews}</p>
        </Card>
        <Card>
          <p className="text-text-muted text-sm">{t("outboundClicks")}</p>
          <p className="mt-1 text-3xl font-semibold">{stats.totalClicks}</p>
        </Card>
      </div>

      <Card>
        <h2 className="font-semibold">{t("dailyViews")}</h2>
        <DailyViewsChart daily={stats.daily} />
      </Card>

      <Card>
        <h2 className="font-semibold">{t("clicksByChannel")}</h2>
        {stats.breakdown.length ? (
          <table className="mt-4 w-full text-sm">
            <thead className="text-text-muted text-left">
              <tr>
                <th className="pb-2 font-normal">{t("channel")}</th>
                <th className="pb-2 text-right font-normal">{t("clicks")}</th>
              </tr>
            </thead>
            <tbody>
              {stats.breakdown.map((row) => (
                <tr key={row.target} className="border-border border-t">
                  <td className="py-2">{TARGET_LABELS[row.target] ?? row.target}</td>
                  <td className="py-2 text-right font-medium">{row.clicks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-text-muted mt-3 text-sm">{t("noClicks")}</p>
        )}
      </Card>
    </div>
  );
}
