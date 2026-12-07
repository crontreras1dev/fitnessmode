import { MessageCircle, Images, Search } from "lucide-react";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCities, getFeaturedTrainers, getTaxonomy } from "@/lib/db/queries";
import { cityPath } from "@/lib/seo/site";
import { ButtonLink } from "@/components/ui/button";
import { HeroSearch } from "@/components/search/hero-search";
import { TrainerCarousel } from "@/components/trainers/trainer-carousel";

export const revalidate = 3600;

const stepIcons = [Search, Images, MessageCircle];

type Props = { params: Promise<{ locale: string }> };

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tc = await getTranslations("common");

  const [taxonomy, cities, featuredTrainers] = await Promise.all([
    getTaxonomy(),
    getCities({ publishedOnly: true }),
    getFeaturedTrainers(24),
  ]);

  const steps = [
    { title: t("step1Title"), body: t("step1Body") },
    { title: t("step2Title"), body: t("step2Body") },
    { title: t("step3Title"), body: t("step3Body") },
  ];

  return (
    <>
      <section className="border-border border-b">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-4 py-20 text-center sm:px-6 sm:py-28">
          <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
            {t("heroTitle")}
          </h1>
          <p className="text-text-muted -mt-3 max-w-lg text-lg text-pretty">{t("heroSubtitle")}</p>
          <div className="w-full max-w-2xl">
            <HeroSearch modalities={taxonomy.modalities} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-10 md:flex-row md:items-center md:gap-16">
          <div className="flex-1">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {t("whatIsTitle")}
            </h2>
            <p className="text-text-muted mt-5 leading-relaxed sm:text-lg">{t("whatIsBody1")}</p>
            <p className="text-text-muted mt-4 leading-relaxed sm:text-lg">{t("whatIsBody2")}</p>
          </div>
          <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6 md:w-5/12">
            <Image
              src="/images/what-is-fitnessmode.png"
              alt={t("whatIsImageAlt")}
              width={1408}
              height={768}
              className="w-full"
              priority
            />
            <ButtonLink href="/search" size="lg" className="w-full rounded-full">
              {t("findTrainers")}
            </ButtonLink>
          </div>
        </div>
      </section>

      {featuredTrainers.length ? (
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("featuredTitle")}</h2>
          <p className="text-text-muted mt-3 sm:text-lg">{t("featuredSubtitle")}</p>
          <div className="mt-6">
            <TrainerCarousel pool={featuredTrainers} count={5} />
          </div>
        </section>
      ) : null}

      {cities.length ? (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t("popularCities")}
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">
            {cities.map((city) => (
              <li key={city.slug}>
                <Link
                  href={cityPath(city.slug)}
                  className="hover:bg-surface-muted group flex flex-col rounded-xl px-4 py-3 transition-colors"
                >
                  <span className="font-medium sm:text-lg">{city.name}</span>
                  <span className="text-text-muted text-sm">
                    {[city.region, city.country_code].filter(Boolean).join(", ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("howItWorks")}</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((step, index) => {
            const Icon = stepIcons[index];
            return (
              <li key={step.title}>
                <div className="bg-brand-soft text-brand-strong inline-flex size-12 items-center justify-center rounded-2xl">
                  <Icon className="size-6" aria-hidden />
                </div>
                <h3 className="mt-4 text-lg font-semibold">
                  <span className="text-brand mr-2 text-sm font-semibold">
                    {tc("step", { n: index + 1 })}
                  </span>
                  {step.title}
                </h3>
                <p className="text-text-muted mt-2 leading-relaxed sm:text-lg">{step.body}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="bg-text text-bg flex flex-col gap-10 rounded-3xl p-10 text-center sm:p-14 md:flex-row md:items-center md:gap-14 md:text-left">
          <div className="flex flex-1 flex-col items-center gap-7 md:items-start">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("ctaTitle")}</h2>
              <p className="text-bg/70 mt-3 max-w-lg leading-relaxed sm:text-lg">{t("ctaBody")}</p>
            </div>
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <ButtonLink href="/signup" size="lg" className="shrink-0 rounded-full">
                {tc("createFreeProfile")}
              </ButtonLink>
              <Link
                href="/for-trainers"
                className="text-bg/80 hover:text-bg shrink-0 rounded-full px-4 py-2 underline underline-offset-4"
              >
                {t("seeHowItWorks")}
              </Link>
            </div>
          </div>
          <Image
            src="/images/are-you-a-trainer.png"
            alt={t("ctaImageAlt")}
            width={1024}
            height={1024}
            className="mx-auto w-full max-w-xs md:w-2/5"
          />
        </div>
      </section>
    </>
  );
}
