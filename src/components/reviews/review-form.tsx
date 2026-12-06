"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import {
  submitReview,
  type SubmitReviewResult,
} from "@/app/[locale]/(public)/rate/[profileId]/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Field, Input, Textarea } from "@/components/ui/form";

export function ReviewForm({ profileId }: { profileId: string }) {
  const t = useTranslations("rate");
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [result, setResult] = useState<SubmitReviewResult | null>(null);
  const [pending, startTransition] = useTransition();

  if (result?.ok) {
    return (
      <div role="status" className="rounded-card border-border bg-surface border p-6 text-center">
        <h2 className="text-lg font-semibold">{t("thanksTitle")}</h2>
        <p className="text-text-muted mt-2">{t("thanksBody")}</p>
      </div>
    );
  }

  const duplicate = result && !result.ok && result.error === "duplicate";
  const failed = result && !result.ok && result.error !== "duplicate";

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(async () =>
          setResult(
            await submitReview(profileId, {
              rating,
              testimonial: form.get("testimonial"),
              name: form.get("name"),
              website: form.get("website"),
            }),
          ),
        );
      }}
    >
      <Field label={t("ratingLabel")}>
        <div className="flex gap-1" role="radiogroup" aria-label={t("ratingLabel")}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={t("starLabel", { n: value })}
              className="text-text-muted min-h-11 min-w-11 p-1 transition-colors hover:text-amber-500"
              onMouseEnter={() => setHovered(value)}
              onMouseLeave={() => setHovered(0)}
              onFocus={() => setHovered(value)}
              onBlur={() => setHovered(0)}
              onClick={() => setRating(value)}
            >
              <Star
                aria-hidden
                className={cn(
                  "size-8",
                  (hovered || rating) >= value && "fill-amber-400 text-amber-500",
                )}
              />
            </button>
          ))}
        </div>
      </Field>
      <Field label={t("nameLabel")} hint={t("nameHint")} htmlFor="review-name">
        <Input id="review-name" name="name" maxLength={80} autoComplete="name" />
      </Field>
      <Field label={t("testimonialLabel")} hint={t("testimonialHint")} htmlFor="review-testimonial">
        <Textarea id="review-testimonial" name="testimonial" maxLength={1000} />
      </Field>
      {/* Honeypot: hidden from humans, bots fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          {t("websiteLabel")}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {duplicate ? (
        <p role="status" className="rounded-card bg-brand-soft text-brand-strong px-4 py-3 text-sm">
          {t("duplicate")}
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="text-danger text-sm">
          {t(rating === 0 ? "errorRating" : "errorGeneric")}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending || rating === 0}>
        {pending ? t("sending") : t("send")}
      </Button>
      <p className="text-text-muted text-xs">{t("onePerDay")}</p>
    </form>
  );
}
