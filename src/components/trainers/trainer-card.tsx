"use client";

import { Gift } from "lucide-react";
import { useMessages, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { termName } from "@/i18n/terms";
import type { Trainer } from "@/lib/db/queries";
import { absoluteUrl, trainerLocationName, trainerProfilePath } from "@/lib/seo/site";
import { RatingSummaryLine } from "@/components/reviews/rating-summary";
import { FavoriteButton } from "./favorite-button";
import { ShareButton } from "./share-button";
import { TrainerAvatar } from "./trainer-avatar";

export function TrainerCard({
  trainer,
  showCity = false,
}: {
  trainer: Trainer;
  showCity?: boolean;
}) {
  const t = useTranslations("trainer");
  const tc = useTranslations("common");
  const messages = useMessages();
  const path = trainerProfilePath(trainer);
  const location = trainerLocationName(trainer, tc("online"));
  const url = absoluteUrl(path);

  return (
    <article className="group rounded-card border-border bg-surface relative flex h-full flex-col items-center gap-4 border px-5 pb-5 pt-14 text-center transition-shadow hover:shadow-md">
      {trainer.trialSession ? (
        <span
          role="img"
          aria-label={t("trialSession")}
          title={t("trialSession")}
          className="border-border bg-surface/90 text-brand-strong absolute top-3 right-3 inline-flex size-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-sm"
        >
          <Gift className="size-4.5" aria-hidden />
        </span>
      ) : null}
      <Link href={path}>
        <TrainerAvatar name={trainer.displayName} avatarUrl={trainer.avatarUrl} size="xl" />
      </Link>

      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold">
          <Link href={path} className="hover:text-brand-strong transition-colors">
            {trainer.displayName}
          </Link>
        </h3>
        <p className="text-text-muted text-xs">
          {showCity ? location : t("trainerIn", { location })}
        </p>
        <RatingSummaryLine
          avg={trainer.ratingAvg}
          count={trainer.ratingCount}
          createdAt={trainer.createdAt}
          starsOnly
          className="mt-0.5"
        />
      </div>

      <p className="text-text-muted min-h-[1.25rem] text-xs uppercase tracking-wide">
        {trainer.modalities.length
          ? trainer.modalities
              .map((modality) => termName(messages, "modalities", modality))
              .join(" · ")
          : "\u00A0"}
      </p>

      <p className="text-text line-clamp-3 min-h-[1.5rem] text-sm leading-relaxed">
        {trainer.headline || trainer.bio ? trainer.headline || trainer.bio : "\u00A0"}
      </p>

      <div className="mt-auto flex w-full items-center justify-between gap-2 pt-2">
        <div className="flex items-center gap-1">
          <ShareButton url={url} title={trainer.displayName} />
          <FavoriteButton slug={trainer.slug} />
        </div>
        <Link
          href={path}
          className="text-text hover:bg-surface-muted rounded-full px-3.5 py-2 text-sm font-medium transition-colors"
        >
          {t("seeProfile")}
        </Link>
      </div>
    </article>
  );
}

export function TrainerGrid({ trainers, showCity }: { trainers: Trainer[]; showCity?: boolean }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {trainers.map((trainer) => (
        <li key={trainer.id} className="flex">
          <div className="flex-1">
            <TrainerCard trainer={trainer} showCity={showCity} />
          </div>
        </li>
      ))}
    </ul>
  );
}
