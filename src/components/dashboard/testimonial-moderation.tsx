"use client";

import { Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import {
  setTestimonialStatus,
  type Review,
} from "@/app/[locale]/(dashboard)/dashboard/reviews/actions";
import { Button } from "@/components/ui/button";

export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={className} aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={
            index < rating
              ? "inline size-4 fill-amber-400 text-amber-500"
              : "text-text-muted/40 inline size-4"
          }
        />
      ))}
    </span>
  );
}

export function TestimonialModeration({ pending }: { pending: Review[] }) {
  const t = useTranslations("reviews");
  const locale = useLocale();
  const [decided, setDecided] = useState<Record<number, "approved" | "rejected">>({});
  const [error, setError] = useState(false);
  const [pendingTransition, startTransition] = useTransition();

  function decide(id: number, status: "approved" | "rejected") {
    startTransition(async () => {
      const result = await setTestimonialStatus({ id, status });
      if (result.ok) setDecided((current) => ({ ...current, [id]: status }));
      else setError(true);
    });
  }

  const open = pending.filter((review) => !(review.id in decided));

  return (
    <>
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {t("moderationError")}
        </p>
      ) : null}
      {!open.length ? <p className="text-text-muted text-sm">{t("noPending")}</p> : null}
      <ul className="flex flex-col gap-3">
        {open.map((review) => (
          <li key={review.id} className="border-border bg-surface rounded-xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <Stars rating={review.rating} />
              <time dateTime={review.created_at} className="text-text-muted text-xs">
                {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                  new Date(review.created_at),
                )}
              </time>
            </div>
            <p className="mt-2 text-sm whitespace-pre-wrap">{review.testimonial_text}</p>
            <p className="text-text-muted mt-1 text-xs">{review.reviewer_name ?? t("anonymous")}</p>
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                disabled={pendingTransition}
                onClick={() => decide(review.id, "approved")}
              >
                {t("approve")}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={pendingTransition}
                onClick={() => decide(review.id, "rejected")}
              >
                {t("reject")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
