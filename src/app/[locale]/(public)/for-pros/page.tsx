import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ButtonLink } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/components/ui/cn";
import { TrainerCard } from "@/components/trainers/trainer-card";
import { TrainerPlans } from "@/components/trainers/trainer-plans";
import type { Trainer } from "@/lib/db/queries";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "forPros" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function ForProsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("forPros");
  const tc = await getTranslations("common");

  const faqs = [1, 2, 3, 4, 5].map((n) => ({
    q: t(`faq${n}Q`),
    a: t(`faq${n}A`),
  }));

  const exampleTrainer: Trainer = {
    id: "example",
    slug: "example",
    displayName: t("exampleName"),
    headline: t("exampleHeadline"),
    bio: "",
    avatarUrl: null,
    rateMin: null,
    rateMax: null,
    currency: "USD",
    tier: "free",
    instagramUrl: null,
    tiktokUrl: null,
    facebookUrl: null,
    youtubeUrl: null,
    linkedinUrl: null,
    websiteUrl: null,
    trialSession: false,
    updatedAt: "",
    createdAt: "",
    ratingAvg: null,
    ratingCount: 0,
    city: { id: 0, slug: "example", name: t("exampleLocation") },
    customLocation: null,
    openingHours: null,
    languages: [],
    education: [],
    category: { id: 0, slug: "personal-trainer", name: "personal-trainer" },
    modalities: [
      { id: 0, slug: "gym", name: "gym" },
      { id: 1, slug: "online", name: "online" },
    ],
    specialties: [
      { id: 0, slug: "strength-training", name: "strength-training" },
      { id: 1, slug: "muscle-gain", name: "muscle-gain" },
    ],
    sessionTypes: [],
    amenities: [],
    equipment: [],
    photos: [],
  };

  const stepDims: Record<number, { width: number; height: number }> = {
    1: { width: 864, height: 1152 },
  };

  const steps = [1, 2, 3, 4].map((n) => ({
    title: t(`step${n}Title`),
    body: t(`step${n}Body`),
    image: `/images/for-pros/step-${n}.png`,
    alt: t(`step${n}ImageAlt`),
    ...(stepDims[n] ?? { width: 1254, height: 1254 }),
  }));

  return (
    <>
      <section className="border-border border-b">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-20 text-center sm:px-6 sm:py-28">
          <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
            {t("heroTitle")}
          </h1>
          <p className="text-text-muted max-w-xl text-lg text-pretty">{t("heroSubtitle")}</p>
          <ButtonLink href="/signup" size="lg" className="rounded-full">
            {tc("createFreeProfile")}
          </ButtonLink>
          <Link
            href="/reviews-guide"
            className="text-text-muted hover:text-text text-sm font-medium underline underline-offset-4"
          >
            {t("reviewsGuideLink")}
          </Link>
        </div>
      </section>

      <section className="border-border border-b">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("kindsTitle")}</h2>
            <p className="text-text-muted mt-3">{t("kindsSubtitle")}</p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {(["trainer", "gym"] as const).map((kind) => (
              <div key={kind} className="border-border rounded-3xl border p-8">
                <h3 className="text-xl font-semibold">{t(`${kind}KindTitle`)}</h3>
                <p className="text-text-muted mt-2 text-pretty">{t(`${kind}KindBody`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("howItWorks")}</h2>
        <ol className="mt-10 flex flex-col gap-12 sm:mt-14 sm:gap-20">
          {steps.map((step, index) => (
            <li key={step.title} className="grid items-center gap-6 md:grid-cols-2 md:gap-12">
              <Image
                src={step.image}
                alt={step.alt}
                width={step.width}
                height={step.height}
                className={cn("mx-auto w-full max-w-sm", index % 2 === 1 && "md:order-2")}
              />
              <div className={cn("text-center md:text-left", index % 2 === 1 && "md:order-1")}>
                <span className="text-brand text-sm font-semibold tracking-wide uppercase">
                  {tc("step", { n: index + 1 })}
                </span>
                <h3 className="mt-1 text-xl font-semibold sm:text-2xl">{step.title}</h3>
                <p className="text-text-muted mt-2 text-pretty">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-border bg-surface-muted/40 border-y">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-4 py-16 text-center sm:px-6 sm:py-20">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t("exampleTitle")}
            </h2>
            <p className="text-text-muted mt-3">{t("exampleSubtitle")}</p>
          </div>
          <div className="w-full max-w-sm">
            <div aria-hidden="true" className="pointer-events-none select-none">
              <TrainerCard trainer={exampleTrainer} />
            </div>
            <p className="text-text-muted mt-3 text-xs tracking-wide uppercase">
              {t("exampleCaption")}
            </p>
          </div>
        </div>
      </section>

      <TrainerPlans className="pb-14" />

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("faqTitle")}</h2>
        <div className="border-border divide-border mt-8 divide-y border-y">
          {faqs.map((faq) => (
            <details key={faq.q} className="group border-border py-5">
              <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium">
                {faq.q}
                <ChevronDown
                  className="text-text-muted size-4 shrink-0 transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="text-text-muted mt-3 leading-relaxed text-pretty">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="bg-text text-bg flex flex-col items-center gap-7 rounded-3xl p-10 text-center sm:p-14">
          <Image
            src="/images/for-pros/more-clients.png"
            alt={t("ctaImageAlt")}
            width={1264}
            height={848}
            className="w-full max-w-md"
          />
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("ctaTitle")}</h2>
            <p className="text-bg/70 mt-3 max-w-xl leading-relaxed">{t("ctaBody")}</p>
          </div>
          <ButtonLink href="/signup" size="lg" className="rounded-full">
            {tc("createFreeProfile")}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
