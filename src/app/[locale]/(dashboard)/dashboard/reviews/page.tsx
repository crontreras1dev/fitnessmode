import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPathname, Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { absoluteUrl } from "@/lib/seo/site";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CopyProfileLink } from "@/components/dashboard/copy-profile-link";
import { ReviewQr } from "@/components/dashboard/review-qr";
import { TestimonialModeration } from "@/components/dashboard/testimonial-moderation";
import { Stars } from "@/components/reviews/rating-summary";
import { requireOwnProfile } from "../data";
import { getReviews } from "./actions";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "reviews" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function ReviewsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("reviews");
  const { profile } = await requireOwnProfile();
  const data = await getReviews();
  const ratePath = `/rate/${profile.id}`;
  const rateUrl = absoluteUrl(getPathname({ href: ratePath, locale: locale as Locale }));

  const pending = data.ok ? data.reviews.filter((r) => r.testimonial_status === "pending") : [];
  const approved = data.ok ? data.reviews.filter((r) => r.testimonial_status === "approved") : [];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-text-muted max-w-2xl text-sm">
        {t("intro")}{" "}
        <Link href="/reviews-guide" className="text-brand font-medium underline">
          {t("guideLink")}
        </Link>
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col items-center gap-4">
          <h2 className="self-start font-semibold">{t("qrTitle")}</h2>
          <p className="text-text-muted self-start text-sm">{t("qrBody")}</p>
          <ReviewQr url={rateUrl} />
          <CopyProfileLink url={rateUrl} />
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">{t("statsTitle")}</h2>
          {!data.ok ? (
            <p role="alert" className="text-danger text-sm">
              {t("loadError")}
            </p>
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-text-muted">{t("averageRating")}</dt>
                <dd className="mt-0.5 flex items-center gap-2 text-2xl font-semibold">
                  {data.average === null ? "—" : data.average.toFixed(1)}
                  {data.average !== null ? <Stars rating={Math.round(data.average)} /> : null}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">{t("totalRatings")}</dt>
                <dd className="mt-0.5 text-2xl font-semibold">{data.ratingCount}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{t("pendingCount")}</dt>
                <dd className="mt-0.5 text-2xl font-semibold">{data.pending}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{t("approvedCount")}</dt>
                <dd className="mt-0.5 text-2xl font-semibold">{data.approved}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{t("rejectedCount")}</dt>
                <dd className="mt-0.5 text-2xl font-semibold">{data.rejected}</dd>
              </div>
            </dl>
          )}
        </Card>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">{t("pendingTitle")}</h2>
        <p className="text-text-muted text-sm">{t("pendingBody")}</p>
        <TestimonialModeration pending={pending} />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">{t("approvedTitle")}</h2>
        {!approved.length ? (
          <p className="text-text-muted text-sm">{t("noApproved")}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {approved.map((review) => (
              <li key={review.id} className="border-border bg-surface rounded-xl border p-4">
                <Stars rating={review.rating} />
                <p className="mt-2 text-sm whitespace-pre-wrap">{review.testimonial_text}</p>
                <p className="text-text-muted mt-1 text-xs">
                  {review.reviewer_name ?? t("anonymous")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div>
        <ButtonLink href="/reviews-guide" variant="secondary">
          {t("guideLink")}
        </ButtonLink>
      </div>
    </div>
  );
}
