import { BadgeCheck, Gift } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { getPathname, Link, permanentRedirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { termName, type TaxonomyKind } from "@/i18n/terms";
import {
  getSuggestedTrainers,
  getTrainerBySlug,
  getTrainerContact,
  getTrainerReviews,
  type Trainer,
} from "@/lib/db/queries";
import { formatRate } from "@/lib/format";
import { breadcrumbJsonLd, trainerPersonJsonLd } from "@/lib/seo/jsonld";
import {
  absoluteUrl,
  cityPath,
  REMOTE_CITY_SLUG,
  trainerLocationName,
  trainerProfilePath,
} from "@/lib/seo/site";
import { Badge } from "@/components/ui/badge";
import { termIcon } from "@/components/ui/term-icon";
import { Card } from "@/components/ui/card";
import { JsonLd } from "@/components/seo/json-ld";
import { FavoriteButton } from "@/components/trainers/favorite-button";
import { ShareButton } from "@/components/trainers/share-button";
import { TrackView } from "@/components/trainers/track-view";
import { TrainerAvatar } from "@/components/trainers/trainer-avatar";
import { NEW_PROFILE_DAYS, TrainerGrid } from "@/components/trainers/trainer-card";
import { TrainerCtaButtons, type TrainerCta } from "@/components/trainers/trainer-cta-buttons";
import { TrainerSocialLinks } from "@/components/trainers/trainer-social-links";
import { RatingSummaryLine, Stars } from "@/components/reviews/rating-summary";

export const revalidate = 3600;
export const dynamicParams = true;

type Props = { params: Promise<{ locale: string; city: string; slug: string }> };
type Translator = Awaited<ReturnType<typeof getTranslations>>;

// Profiles are rendered on first request and cached (ISR).
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const [t, tc, messages] = await Promise.all([
    getTranslations({ locale, namespace: "trainer" }),
    getTranslations({ locale, namespace: "common" }),
    getMessages({ locale }),
  ]);
  const trainer = await getTrainerBySlug(slug);
  if (!trainer) return {};
  const role =
    trainer.category != null
      ? termName(messages, "categories", trainer.category)
      : t("defaultRole");
  const location = trainerLocationName(trainer, tc("online"));
  const title = t("metaTitle", { name: trainer.displayName, role, location });
  const description =
    trainer.headline ??
    trainer.bio?.slice(0, 155) ??
    t("metaFallbackDescription", { role, location });
  const path = getPathname({
    href: trainerProfilePath(trainer),
    locale: locale as Locale,
  });
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "profile" },
  };
}

async function buildCtas(trainer: Trainer, t: Translator): Promise<TrainerCta[]> {
  const ctas: TrainerCta[] = [];
  if (trainer.instagramUrl)
    ctas.push({ target: "instagram", href: trainer.instagramUrl, label: t("viewInstagram") });
  if (trainer.tiktokUrl)
    ctas.push({ target: "tiktok", href: trainer.tiktokUrl, label: t("viewTiktok") });
  if (trainer.facebookUrl)
    ctas.push({ target: "facebook", href: trainer.facebookUrl, label: t("viewFacebook") });
  if (trainer.youtubeUrl)
    ctas.push({ target: "youtube", href: trainer.youtubeUrl, label: t("viewYoutube") });
  if (trainer.linkedinUrl)
    ctas.push({ target: "linkedin", href: trainer.linkedinUrl, label: t("viewLinkedin") });
  if (trainer.websiteUrl)
    ctas.push({ target: "website", href: trainer.websiteUrl, label: t("visitWebsite") });

  if (trainer.tier === "pro") {
    const contact = await getTrainerContact(trainer.id);
    if (contact?.whatsapp) {
      const digits = contact.whatsapp.replace(/\D/g, "");
      ctas.unshift({ target: "whatsapp", href: `https://wa.me/${digits}`, label: t("whatsapp") });
    }
    if (contact?.phone)
      ctas.push({ target: "phone", href: `tel:${contact.phone}`, label: t("call") });
  }
  return ctas;
}

const SOCIAL_TARGETS: ReadonlySet<string> = new Set([
  "instagram",
  "tiktok",
  "facebook",
  "youtube",
  "linkedin",
  "website",
]);

function BadgeSection({
  title,
  terms,
  tone = "neutral",
  kind,
}: {
  title: string;
  terms: { slug: string; name: string }[];
  tone?: "neutral" | "brand";
  kind?: TaxonomyKind;
}) {
  if (!terms.length) return null;
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {terms.map((term) => (
          <Badge
            key={term.slug}
            tone={tone}
            size="lg"
            icon={kind ? termIcon(kind, term.slug) : undefined}
          >
            {term.name}
          </Badge>
        ))}
      </div>
    </section>
  );
}

export default async function TrainerProfilePage({ params }: Props) {
  const { locale, city: citySlug, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("trainer");
  const tc = await getTranslations("common");
  const messages = await getMessages();

  const trainer = await getTrainerBySlug(slug);
  if (!trainer) notFound();
  const expectedCity = trainer.city?.slug ?? REMOTE_CITY_SLUG;
  if (expectedCity !== citySlug)
    permanentRedirect({ href: trainerProfilePath(trainer), locale: locale as Locale });

  const isGym = trainer.category?.slug === "gym";
  const [ctas, suggestions, reviewData] = await Promise.all([
    buildCtas(trainer, t),
    getSuggestedTrainers(trainer, 3),
    getTrainerReviews(trainer.id),
  ]);
  const testimonials = reviewData.reviews.filter((review) => review.testimonial);
  const socialLinks = ctas.filter((cta) => SOCIAL_TARGETS.has(cta.target));
  const contactCtas = ctas.filter((cta) => !SOCIAL_TARGETS.has(cta.target));
  const location = trainerLocationName(trainer, tc("online"));
  const rate = formatRate(trainer.rateMin, trainer.rateMax, locale);
  const isNew = Date.now() - new Date(trainer.createdAt).getTime() < NEW_PROFILE_DAYS * 86_400_000;
  const hasReviews = trainer.ratingAvg !== null && trainer.ratingCount > 0;
  const name = (kind: Parameters<typeof termName>[1], term: { slug: string; name: string }) =>
    termName(messages, kind, term);
  const localizedPath = (path: string) => getPathname({ href: path, locale: locale as Locale });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <TrackView profileId={trainer.id} />
      <JsonLd
        data={[
          trainerPersonJsonLd(
            {
              ...trainer,
              sameAs: [
                trainer.instagramUrl,
                trainer.tiktokUrl,
                trainer.facebookUrl,
                trainer.youtubeUrl,
                trainer.linkedinUrl,
                trainer.websiteUrl,
              ],
              rating:
                trainer.ratingAvg !== null
                  ? { value: trainer.ratingAvg, count: trainer.ratingCount }
                  : null,
            },
            tc("online"),
            localizedPath,
          ),
          breadcrumbJsonLd([
            { name: tc("home"), path: localizedPath("/") },
            trainer.city
              ? {
                  name: tc("trainersIn", { city: trainer.city.name }),
                  path: localizedPath(cityPath(trainer.city.slug)),
                }
              : { name: tc("trainers"), path: localizedPath("/search") },
            { name: trainer.displayName, path: localizedPath(trainerProfilePath(trainer)) },
          ]),
        ]}
      />
      <nav aria-label={tc("breadcrumb")} className="text-text-muted text-sm">
        <Link href="/" className="hover:text-text">
          {tc("home")}
        </Link>{" "}
        /{" "}
        {trainer.city ? (
          <>
            <Link href={cityPath(trainer.city.slug)} className="hover:text-text">
              {trainer.city.name}
            </Link>{" "}
            /{" "}
          </>
        ) : null}
        <span className="text-text">{trainer.displayName}</span>
      </nav>

      <div className="mt-8 grid gap-6 md:grid-cols-[2fr_1fr]">
        <aside className="md:order-2">
          <div className="mb-3 flex items-center justify-end gap-2">
            <ShareButton
              url={absoluteUrl(localizedPath(trainerProfilePath(trainer)))}
              title={trainer.displayName}
            />
            <FavoriteButton slug={trainer.slug} />
          </div>
          <Card className="flex flex-col gap-5 md:sticky md:top-20">
            <TrainerAvatar
              name={trainer.displayName}
              avatarUrl={trainer.avatarUrl}
              size="fluid"
              shape="square"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{trainer.displayName}</h1>
                {trainer.tier === "pro" ? (
                  <Badge tone="pro" icon={BadgeCheck}>
                    {t("verified")}
                  </Badge>
                ) : null}
              </div>
              <p className="text-text-muted mt-1">
                {trainer.category
                  ? t("categoriesIn", {
                      categories: name("categories", trainer.category),
                      location,
                    })
                  : location}
              </p>
              {isGym && trainer.customLocation ? (
                <p className="text-text-muted mt-1 text-sm">{trainer.customLocation}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              <TrainerSocialLinks profileId={trainer.id} links={socialLinks} />
            </div>
            {rate ? (
              <div>
                <h2 className="text-text-muted text-sm">
                  {isGym ? t("ratePerMonth") : t("ratePerSession")}
                </h2>
                <p className="mt-1 text-xl font-semibold">{rate}</p>
              </div>
            ) : null}
            {isGym && trainer.openingHours ? (
              <div>
                <h2 className="text-text-muted text-sm">{t("openingHours")}</h2>
                <p className="mt-1 text-sm whitespace-pre-line">{trainer.openingHours}</p>
              </div>
            ) : null}
            <TrainerCtaButtons profileId={trainer.id} ctas={contactCtas} />
          </Card>
        </aside>

        <div className="flex min-w-0 flex-col gap-10 md:order-1">
          {trainer.headline ? (
            <p className="text-2xl font-semibold tracking-tight sm:text-3xl">{trainer.headline}</p>
          ) : null}
          {trainer.trialSession || isNew || hasReviews ? (
            <div className="flex items-center gap-3">
              {!isGym && trainer.trialSession ? (
                <Badge tone="brand" size="lg" icon={Gift}>
                  {t("trialSession")}
                </Badge>
              ) : null}
              {isNew ? (
                <Badge tone="neutral" size="lg">
                  {t("newBadge")}
                </Badge>
              ) : null}
              <RatingSummaryLine
                avg={trainer.ratingAvg}
                count={trainer.ratingCount}
                createdAt={trainer.createdAt}
                showNewBadge={false}
                countHref="#testimonials"
              />
            </div>
          ) : null}
          {trainer.photos.length ? (
            <section>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {trainer.photos.map((photo) => (
                  // eslint-disable-next-line @next/next/no-img-element -- arbitrary trainer-provided hosts
                  <img
                    key={photo.id}
                    src={photo.url}
                    alt={t("galleryPhotoAlt", { name: trainer.displayName })}
                    loading="lazy"
                    className="aspect-square w-full rounded-xl object-cover"
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section>
            <h2 className="text-lg font-semibold">{t("about")}</h2>
            <p className="text-text-muted mt-3 whitespace-pre-line">{trainer.bio}</p>
          </section>

          <BadgeSection
            title={t("specialties")}
            terms={trainer.specialties.map((term) => ({
              slug: term.slug,
              name: name("specialties", term),
            }))}
            kind="specialties"
          />
          {!isGym ? (
            <BadgeSection
              title={t("trains")}
              terms={trainer.modalities.map((term) => ({
                slug: term.slug,
                name: name("modalities", term),
              }))}
              tone="brand"
              kind="modalities"
            />
          ) : null}
          <BadgeSection
            title={t("sessionFormat")}
            terms={trainer.sessionTypes.map((term) => ({
              slug: term.slug,
              name: name("sessionTypes", term),
            }))}
            tone="brand"
            kind="sessionTypes"
          />
          <BadgeSection
            title={t("equipment")}
            terms={trainer.equipment.map((term) => ({
              slug: term.slug,
              name: name("equipment", term),
            }))}
            kind="equipment"
          />

          {!isGym && trainer.education.length ? (
            <section>
              <h2 className="text-lg font-semibold">{t("academicBackground")}</h2>
              <ul className="mt-3 flex flex-col gap-1.5">
                {trainer.education.map((entry, index) => (
                  <li key={index} className="text-text-muted text-sm">
                    <span className="text-text font-medium">{entry.degree}</span>
                    {entry.institution ? ` — ${entry.institution}` : ""}
                    {entry.year ? `, ${entry.year}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <BadgeSection
            title={isGym ? t("amenities") : t("extras")}
            terms={trainer.amenities.map((term) => ({
              slug: term.slug,
              name: name("amenities", term),
            }))}
            kind="amenities"
          />
          <BadgeSection
            title={t("languages")}
            terms={trainer.languages.map((language) => ({ slug: language, name: language }))}
          />

          {testimonials.length ? (
            <section id="testimonials" className="scroll-mt-24">
              <h2 className="text-lg font-semibold">{t("testimonials")}</h2>
              <ul className="mt-3 flex flex-col gap-3">
                {testimonials.map((review) => (
                  <li key={review.id} className="border-border bg-surface rounded-2xl border p-5">
                    <div className="flex items-center justify-between gap-2">
                      <Stars rating={review.rating} />
                      <time dateTime={review.createdAt} className="text-text-muted text-xs">
                        {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                          new Date(review.createdAt),
                        )}
                      </time>
                    </div>
                    <p className="text-text-muted mt-2 text-sm whitespace-pre-wrap">
                      {review.testimonial}
                    </p>
                    {review.reviewerName ? (
                      <p className="mt-1 text-xs font-medium">{review.reviewerName}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>

      {suggestions.length ? (
        <section className="mt-14">
          <h2 className="text-lg font-semibold">{t("otherTrainers")}</h2>
          <div className="mt-4">
            <TrainerGrid trainers={suggestions} showCity />
          </div>
        </section>
      ) : null}
    </div>
  );
}
