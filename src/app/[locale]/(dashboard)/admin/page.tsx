import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import type { Database } from "@/lib/db/types";
import { getTaxonomy } from "@/lib/db/queries";
import { absoluteUrl } from "@/lib/seo/site";
import { getAdminAnalytics } from "@/lib/analytics/admin";
import { analyticsDays } from "@/lib/analytics/summary";
import { AnalyticsPanel } from "@/components/admin/analytics-panel";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { InviteManager, type InviteSummary } from "@/components/admin/invite-manager";
import { Card } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { ModerationList, type AdminProfile } from "@/components/admin/moderation-list";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ days?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("metaTitle"), robots: { index: false } };
}

type ProfileStatus = Database["public"]["Enums"]["profile_status"];

export default async function AdminPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ctx = await requireAdmin();
  if (!ctx) notFound();

  const ta = await getTranslations("adminAnalytics");
  const td = await getTranslations("dashboard");
  const tStatus = (status: ProfileStatus) => td(`status.${status}`);
  const days = analyticsDays((await searchParams).days);
  const stats = await getAdminAnalytics(days);
  if (!stats) notFound();
  const profiles: AdminProfile[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await ctx.admin
      .from("profiles")
      .select(
        "id, slug, display_name, headline, avatar_url, status, tier, moderation_note, created_at, city:cities(slug, name), category:categories(id, slug, name)",
      )
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + 999);
    if (error) throw new Error("Could not load profiles");
    profiles.push(...data);
    if (data.length < 1000) break;
  }

  const [taxonomy, { data: inviteRows }] = await Promise.all([
    getTaxonomy(),
    ctx.admin
      .from("profile_invites")
      .select("token, email, tier, profile, claimed_at, expires_at, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  const now = Date.now();
  const invites: InviteSummary[] = (inviteRows ?? []).map((row) => {
    const draft = row.profile as { displayName?: string };
    return {
      token: row.token,
      email: row.email,
      displayName: draft.displayName || row.email || "—",
      tier: row.tier,
      claimUrl: absoluteUrl(`/claim/${row.token}`),
      status: row.claimed_at
        ? "claimed"
        : new Date(row.expires_at).getTime() < now
          ? "expired"
          : "pending",
      createdAt: row.created_at,
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{ta("overview")}</h1>
      <AnalyticsPanel stats={stats} days={days} path="/admin" />
      <div className="grid gap-4 sm:grid-cols-4">
        {(["pending", "active", "suspended", "newProfiles"] as const).map((status) => (
          <Card key={status}>
            <p>{status === "newProfiles" ? ta(status) : tStatus(status)}</p>
            <p className="text-2xl font-semibold">
              {
                profiles.filter((profile) =>
                  status === "newProfiles"
                    ? profile.created_at >= stats.since
                    : profile.status === status,
                ).length
              }
            </p>
          </Card>
        ))}
      </div>
      {([false, true] as const).map((noClicks) => (
        <Card key={String(noClicks)}>
          <h2 className="font-semibold">{ta(noClicks ? "noClicks" : "top")}</h2>
          <p className="text-text-muted text-sm">{ta("rankingHint")}</p>
          <ul className="mt-3 flex flex-col gap-2">
            {stats.profiles
              .filter((row) => row.views > 0 && (!noClicks || row.clicks === 0))
              .slice(0, 10)
              .map((row) => (
                <li key={row.id}>
                  <Link
                    className="text-brand underline"
                    href={`/admin/analytics/${row.id}?days=${days}`}
                  >
                    {profiles.find((profile) => profile.id === row.id)?.display_name ?? row.id}
                  </Link>
                  {" · "}
                  {ta("ranking", { views: row.views, clicks: row.clicks })}
                </li>
              ))}
          </ul>
          {!stats.profiles.some((row) => row.views > 0 && (!noClicks || row.clicks === 0)) && (
            <p>{ta("empty")}</p>
          )}
        </Card>
      ))}
      <InviteManager taxonomy={taxonomy} invites={invites} />
      <AnnouncementForm />
      <ModerationList profiles={profiles} />
    </div>
  );
}
