import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "reviewsGuide" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function ReviewsGuidePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("reviewsGuide");

  const steps = [1, 2, 3, 4, 5].map((n) => ({
    title: t(`step${n}Title`),
    body: t(`step${n}Body`),
    image: `/images/reviews-guide/step-${n}-review.png`,
    alt: t(`step${n}ImageAlt`),
  }));
  const faqs = [1, 2, 3, 4].map((n) => ({
    q: t(`faq${n}Q`),
    a: t(`faq${n}A`),
  }));

  return (
    <>
      <section className="border-border border-b">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-20 text-center sm:px-6 sm:py-28">
          <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl">
            {t("heroTitle")}
          </h1>
          <p className="text-text-muted max-w-xl text-lg text-pretty">{t("heroSubtitle")}</p>
          <ButtonLink href="/dashboard/reviews" size="lg" className="rounded-full">
            {t("cta")}
          </ButtonLink>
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
                width={1024}
                height={1024}
                className={cn("mx-auto w-full max-w-sm", index % 2 === 1 && "md:order-2")}
              />
              <div className={cn("text-center md:text-left", index % 2 === 1 && "md:order-1")}>
                <span className="text-brand text-sm font-semibold tracking-wide uppercase">
                  {t("step", { n: index + 1 })}
                </span>
                <h3 className="mt-1 text-xl font-semibold sm:text-2xl">{step.title}</h3>
                <p className="text-text-muted mt-2 text-pretty">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-border bg-surface-muted/40 border-y">
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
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
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <div className="bg-text text-bg mt-14 flex flex-col items-center gap-7 rounded-3xl p-10 text-center sm:p-14">
          <Image
            src="/images/reviews-guide/collecting-reviews.png"
            alt={t("ctaImageAlt")}
            width={1264}
            height={848}
            className="w-full max-w-md"
          />
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("ctaTitle")}</h2>
            <p className="text-bg/70 mt-3 max-w-xl leading-relaxed">{t("ctaBody")}</p>
          </div>
          <ButtonLink href="/dashboard/reviews" size="lg" className="rounded-full">
            {t("cta")}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
