import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { summarizeEvents } from "@/lib/analytics/summary";
import { Card } from "@/components/ui/card";
import { DailyViewsChart } from "@/components/dashboard/daily-views-chart";

export async function AnalyticsPanel({
  stats,
  days,
  path,
}: {
  stats: ReturnType<typeof summarizeEvents>;
  days: number;
  path: string;
}) {
  const t = await getTranslations("adminAnalytics");
  const locale = await getLocale();
  const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return (
    <section className="flex flex-col gap-4">
      <nav className="flex gap-3" aria-label={t("range")}>
        {[7, 30, 90].map((range) => (
          <Link
            key={range}
            href={`${path}?days=${range}`}
            aria-current={days === range ? "page" : undefined}
            className={
              days === range ? "text-brand font-semibold underline" : "text-text-muted underline"
            }
          >
            {t("days", { days: range })}
          </Link>
        ))}
      </nav>
      <p className="text-text-muted text-sm">{t("caveat")}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["views", numbers.format(stats.views)],
            ["clicks", numbers.format(stats.clicks)],
            ["ratio", `${numbers.format(stats.ratio)}%`],
          ] as const
        ).map(([label, value]) => (
          <Card key={label}>
            <p className="text-text-muted text-sm">{t(label)}</p>
            <p className="text-3xl font-semibold">{value}</p>
          </Card>
        ))}
      </div>
      <Card>
        <h2 className="font-semibold">{t("daily")}</h2>
        <DailyViewsChart daily={stats.daily} />
      </Card>
      <Card>
        <h2 className="font-semibold">{t("channels")}</h2>
        {stats.channels.length ? (
          <ul className="mt-3 flex flex-col gap-2">
            {stats.channels.map(({ target, count }) => (
              <li key={target} className="flex justify-between gap-4">
                <span>{target}</span>
                <span>{numbers.format(count)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-text-muted mt-3">{t("empty")}</p>
        )}
      </Card>
    </section>
  );
}
