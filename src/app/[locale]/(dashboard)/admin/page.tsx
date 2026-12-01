import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import type { Database } from "@/lib/db/types";
import { ModerationList } from "@/components/admin/moderation-list";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("metaTitle"), robots: { index: false } };
}

type ProfileStatus = Database["public"]["Enums"]["profile_status"];
const STATUS_ORDER: Record<ProfileStatus, number> = { pending: 0, suspended: 1, active: 2 };

export default async function AdminPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const ctx = await requireAdmin();
  if (!ctx) notFound();

  const { data } = await ctx.admin
    .from("profiles")
    .select(
      "id, slug, display_name, headline, avatar_url, status, tier, moderation_note, created_at, city:cities(slug, name)",
    )
    .order("created_at", { ascending: false });

  const profiles = (data ?? []).sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status],
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <ModerationList profiles={profiles} />
    </div>
  );
}
