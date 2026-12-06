"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import {
  setTestimonialStatus,
  type Review,
} from "@/app/[locale]/(dashboard)/dashboard/reviews/actions";
import { Stars } from "@/components/reviews/rating-summary";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Status = "pending" | "approved" | "rejected";
const TONES: Record<Status, "amber" | "brand" | "danger"> = {
  pending: "amber",
  approved: "brand",
  rejected: "danger",
};

/**
 * All submitted testimonials stay listed after a decision so the trainer can
 * change their mind: pending → publish/reject, approved → unpublish,
 * rejected → publish.
 */
export function TestimonialModeration({ reviews }: { reviews: Review[] }) {
  const t = useTranslations("reviews");
  const locale = useLocale();
  const [statuses, setStatuses] = useState<Record<number, Status>>({});
  const [error, setError] = useState(false);
  const [pendingTransition, startTransition] = useTransition();

  function decide(id: number, status: Status) {
    startTransition(async () => {
      const result = await setTestimonialStatus({ id, status });
      if (result.ok) setStatuses((current) => ({ ...current, [id]: status }));
      else setError(true);
    });
  }

  if (!reviews.length) {
    return <p className="text-text-muted text-sm">{t("noTestimonials")}</p>;
  }

  return (
    <>
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {t("moderationError")}
        </p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {reviews.map((review) => {
          const status = statuses[review.id] ?? (review.testimonial_status as Status);
          return (
            <li key={review.id} className="border-border bg-surface rounded-xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <Stars rating={review.rating} />
                <div className="flex items-center gap-2">
                  <Badge tone={TONES[status]}>{t(`status.${status}`)}</Badge>
                  <time dateTime={review.created_at} className="text-text-muted text-xs">
                    {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                      new Date(review.created_at),
                    )}
                  </time>
                </div>
              </div>
              <p className="mt-2 text-sm whitespace-pre-wrap">{review.testimonial_text}</p>
              <p className="text-text-muted mt-1 text-xs">
                {review.reviewer_name ?? t("anonymous")}
              </p>
              <div className="mt-3 flex gap-2">
                {status !== "approved" ? (
                  <Button
                    size="sm"
                    disabled={pendingTransition}
                    onClick={() => decide(review.id, "approved")}
                  >
                    {t("approve")}
                  </Button>
                ) : null}
                {status !== "rejected" ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={pendingTransition}
                    onClick={() => decide(review.id, "rejected")}
                  >
                    {status === "approved" ? t("unpublish") : t("reject")}
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
