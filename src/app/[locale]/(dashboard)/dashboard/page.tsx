import { Ban, CircleCheck, Clock, Crown, User } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPathname, Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { absoluteUrl, trainerProfilePath } from "@/lib/seo/site";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CopyProfileLink } from "@/components/dashboard/copy-profile-link";
import { getStats, requireOwnProfile } from "./data";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ welcome?: string }>;
};

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function DashboardPage({ params, searchParams }: Props) {
  const [{ locale }, { welcome }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const t = await getTranslations("dashboard");
  const { profile } = await requireOwnProfile();
  const stats = await getStats(30);
  const publicPath = trainerProfilePath(profile);
  const publicUrl = absoluteUrl(getPathname({ href: publicPath, locale: locale as Locale }));

  return (
    <div className="flex flex-col gap-6">
      {welcome ? (
        <p role="status" className="bg-brand-soft text-brand-strong rounded-2xl px-5 py-4 text-sm">
          {t("welcome", { name: profile.display_name })}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("greeting", { name: profile.display_name })}
        </h1>
        <div className="flex gap-2">
          <Badge
            tone={
              profile.status === "active"
                ? "brand"
                : profile.status === "suspended"
                  ? "danger"
                  : "amber"
            }
            icon={
              profile.status === "active"
                ? CircleCheck
                : profile.status === "suspended"
                  ? Ban
                  : Clock
            }
            className="capitalize"
          >
            {t(`status.${profile.status}`)}
          </Badge>
          <Badge
            tone={profile.tier === "pro" ? "pro" : "neutral"}
            icon={profile.tier === "pro" ? Crown : User}
            className="uppercase"
          >
            {t(`tier.${profile.tier}`)}
          </Badge>
        </div>
      </div>
      <Card className="flex flex-col gap-3">
        <p className="text-text-muted">{t(`statusCopy.${profile.status}`)}</p>
        {profile.status === "active" ? (
          <p className="text-sm">
            {t("publicPage")}{" "}
            <Link href={publicPath} className="text-brand font-medium underline underline-offset-4">
              {publicPath}
            </Link>
          </p>
        ) : null}
      </Card>
      {profile.status === "active" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <p className="text-text-muted text-sm">{t("views30d")}</p>
            <p className="mt-1 text-3xl font-semibold">{stats.totalViews}</p>
          </Card>
          <Card>
            <p className="text-text-muted text-sm">{t("clicks30d")}</p>
            <p className="mt-1 text-3xl font-semibold">{stats.totalClicks}</p>
          </Card>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <ButtonLink href="/dashboard/profile" variant="secondary">
          {t("editProfile")}
        </ButtonLink>
        {profile.status === "active" ? (
          <ButtonLink href="/dashboard/stats" variant="secondary">
            {t("viewStats")}
          </ButtonLink>
        ) : null}
        {profile.status === "active" ? <CopyProfileLink url={publicUrl} /> : null}
      </div>
    </div>
  );
}
