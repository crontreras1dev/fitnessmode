import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getTrainerById } from "@/lib/db/queries";
import { trainerProfilePath } from "@/lib/seo/site";
import { ReviewForm } from "@/components/reviews/review-form";
import { TrainerAvatar } from "@/components/trainers/trainer-avatar";

type Props = { params: Promise<{ locale: string; profileId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "rate" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function RateTrainerPage({ params }: Props) {
  const { locale, profileId } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("rate");
  const trainer = await getTrainerById(profileId);
  if (!trainer) notFound();

  const profilePath = trainerProfilePath(trainer);

  return (
    <section className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-12 sm:px-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <TrainerAvatar name={trainer.displayName} avatarUrl={trainer.avatarUrl} size="lg" />
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("title", { name: trainer.displayName })}
        </h1>
        <p className="text-text-muted text-sm">{t("subtitle")}</p>
      </div>
      <ReviewForm profileId={trainer.id} />
      <p className="text-center text-sm">
        <Link href={profilePath} className="text-brand font-medium underline underline-offset-4">
          {t("viewProfile")}
        </Link>
      </p>
    </section>
  );
}
