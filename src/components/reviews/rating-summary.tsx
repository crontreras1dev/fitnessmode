import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/components/ui/cn";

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

const NEW_PROFILE_DAYS = 30;

/**
 * Rating line for cards and profile headers: stars + average + count when the
 * trainer has reviews, a "New" badge for recent profiles, and a muted
 * "No reviews yet" otherwise — never empty gray stars.
 */
export function RatingSummaryLine({
  avg,
  count,
  createdAt,
  starsOnly = false,
  showNewBadge = true,
  countHref,
  className,
}: {
  avg: number | null;
  count: number;
  createdAt: string;
  starsOnly?: boolean;
  showNewBadge?: boolean;
  countHref?: string;
  className?: string;
}) {
  const t = useTranslations("trainer");
  if (avg !== null && count > 0) {
    if (starsOnly) {
      return <Stars rating={Math.round(avg)} className={className} />;
    }
    return (
      <p className={cn("flex items-center gap-1.5 text-sm", className)}>
        <Stars rating={Math.round(avg)} />
        <span className="font-semibold">{avg.toFixed(1)}</span>
        {countHref ? (
          <a href={countHref} className="text-text-muted hover:text-text underline underline-offset-2">
            {t("reviewCount", { count })}
          </a>
        ) : (
          <span className="text-text-muted">{t("reviewCount", { count })}</span>
        )}
      </p>
    );
  }
  const isNew = Date.now() - new Date(createdAt).getTime() < NEW_PROFILE_DAYS * 86_400_000;
  if (isNew && showNewBadge) {
    return (
      <Badge tone="neutral" className={className}>
        {t("newBadge")}
      </Badge>
    );
  }
  return <p className={cn("min-h-5 text-sm", className)} aria-hidden="true" />;
}
