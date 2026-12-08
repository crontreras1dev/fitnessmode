"use client";

import { BadgeCheck, Gift, Star } from "lucide-react";
import { useLocale, useMessages, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { termName } from "@/i18n/terms";
import type { Trainer } from "@/lib/db/queries";
import { formatRate } from "@/lib/format";
import { absoluteUrl, trainerLocationName, trainerProfilePath } from "@/lib/seo/site";
import { FavoriteButton } from "./favorite-button";
import { ShareButton } from "./share-button";
import { TrainerAvatar } from "./trainer-avatar";

export const NEW_PROFILE_DAYS = 30;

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
  const locale = useLocale();
  const path = trainerProfilePath(trainer);
  const location = trainerLocationName(trainer, tc("online"));
  const url = absoluteUrl(path);
  const rate = formatRate(trainer.rateMin, trainer.rateMax, locale);
  const isNew =
    Date.now() - new Date(trainer.createdAt).getTime() < NEW_PROFILE_DAYS * 86_400_000;
  const hasBadges = trainer.trialSession || trainer.tier === "pro" || isNew;

  return (
    <article className="group flex h-full flex-col">
      <div className="relative">
        <Link
          href={path}
          aria-label={trainer.displayName}
          className="block overflow-hidden rounded-xl"
        >
          <div className="transition-transform duration-300 group-hover:scale-[1.03]">
            <TrainerAvatar
              name={trainer.displayName}
              avatarUrl={trainer.avatarUrl}
              size="fluid"
              shape="square"
            />
          </div>
        </Link>
        {hasBadges ? (
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            {trainer.trialSession ? (
              <span
                role="img"
                aria-label={t("trialSession")}
                title={t("trialSession")}
                className="bg-surface/90 text-brand inline-flex size-8 items-center justify-center rounded-full shadow-sm backdrop-blur-sm"
              >
                <Gift className="size-4" aria-hidden />
              </span>
            ) : null}
            {trainer.tier === "pro" ? (
              <span
                role="img"
                aria-label={t("verified")}
                title={t("verified")}
                className="bg-surface/90 text-pro inline-flex size-8 items-center justify-center rounded-full shadow-sm backdrop-blur-sm"
              >
                <BadgeCheck className="size-4" aria-hidden />
              </span>
            ) : null}
            {isNew ? (
              <span className="bg-surface/90 text-text inline-flex h-8 items-center rounded-full px-2.5 text-xs font-semibold shadow-sm backdrop-blur-sm">
                {t("newBadge")}
              </span>
            ) : null}
          </div>
        ) : null}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <ShareButton
            url={url}
            title={trainer.displayName}
            className="bg-surface/90 size-8 border-0 shadow-sm backdrop-blur-sm hover:bg-surface"
          />
          <FavoriteButton
            slug={trainer.slug}
            className="bg-surface/90 size-8 border-0 shadow-sm backdrop-blur-sm hover:bg-surface"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="min-w-0 truncate font-medium">
            <Link href={path} className="hover:text-brand-strong transition-colors">
              {trainer.displayName}
            </Link>
          </h3>
          {trainer.ratingAvg !== null && trainer.ratingCount > 0 ? (
            <span className="flex shrink-0 items-center gap-1 text-sm">
              <Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden />
              <span className="font-medium">{trainer.ratingAvg.toFixed(1)}</span>
              <span className="text-text-muted">({trainer.ratingCount})</span>
            </span>
          ) : null}
        </div>
        <p className="text-text-muted truncate text-sm">
          {showCity ? location : t("trainerIn", { location })}
          {rate ? ` · ${rate}` : ""}
        </p>
        <p className="text-text-muted min-h-[1.25rem] truncate text-sm">
          {trainer.modalities.length
            ? trainer.modalities
                .map((modality) => termName(messages, "modalities", modality))
                .join(" · ")
            : " "}
        </p>
        {trainer.headline || trainer.bio ? (
          <p className="text-text-muted mt-0.5 line-clamp-2 text-sm">
            {trainer.headline || trainer.bio}
          </p>
        ) : null}
        <Link
          href={path}
          className="text-text mt-1.5 self-start text-sm font-medium underline underline-offset-4"
        >
          {t("seeProfile")}
        </Link>
      </div>
    </article>
  );
}

export function TrainerGrid({ trainers, showCity }: { trainers: Trainer[]; showCity?: boolean }) {
  return (
    <ul className="grid gap-x-4 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {trainers.map((trainer) => (
        <li key={trainer.id}>
          <TrainerCard trainer={trainer} showCity={showCity} />
        </li>
      ))}
    </ul>
  );
}
