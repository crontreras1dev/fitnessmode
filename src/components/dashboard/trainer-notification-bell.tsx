"use client";

import { Bell } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  getTrainerNotifications,
  markTrainerNotificationsRead,
} from "@/app/[locale]/(dashboard)/dashboard/reviews/notification-actions";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

type NotificationData = Extract<Awaited<ReturnType<typeof getTrainerNotifications>>, { ok: true }>;

export function TrainerNotificationBell() {
  const t = useTranslations("trainerNotifications");
  const locale = useLocale();
  const details = useRef<HTMLDetailsElement>(null);
  const [data, setData] = useState<NotificationData | null>(null);
  const [error, setError] = useState(false);
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [pending, startTransition] = useTransition();
  const [loadedPage, setLoadedPage] = useState(-1);

  useEffect(() => {
    let active = true;
    let loading = false;
    async function refresh() {
      if (
        loading ||
        !details.current?.getClientRects().length ||
        getComputedStyle(details.current).visibility === "hidden"
      )
        return;
      loading = true;
      try {
        const result = await getTrainerNotifications(page);
        if (!active) return;
        if (result.ok) {
          setData(result);
          setLoadedPage(page);
          setError(false);
          // Opening the bell means the trainer saw the notifications — clear
          // the unread badge automatically.
          if (details.current?.open && result.unread > 0) {
            const read = await markTrainerNotificationsRead({ before: result.snapshotAt });
            if (active && read.ok) setVersion((value) => value + 1);
          }
        } else setError(true);
      } catch {
        if (active) setError(true);
      } finally {
        loading = false;
      }
    }
    void refresh();
    const visibleRefresh = () => {
      if (!document.hidden) void refresh();
    };
    const timer = window.setInterval(visibleRefresh, 30000);
    window.addEventListener("focus", visibleRefresh);
    document.addEventListener("visibilitychange", visibleRefresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", visibleRefresh);
      document.removeEventListener("visibilitychange", visibleRefresh);
    };
  }, [page, version]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && details.current?.open) {
        details.current.open = false;
        details.current.querySelector("summary")?.focus();
      }
    };
    const outside = (event: PointerEvent) => {
      if (details.current && !details.current.contains(event.target as Node))
        details.current.open = false;
    };
    window.addEventListener("keydown", close);
    window.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", close);
      window.removeEventListener("pointerdown", outside);
    };
  }, []);

  function markRead(input: { id: number } | { before: string }) {
    startTransition(async () => {
      try {
        const result = await markTrainerNotificationsRead(input);
        if (result.ok) setVersion((value) => value + 1);
        else setError(true);
      } catch {
        setError(true);
      }
    });
  }

  return (
    <details
      ref={details}
      className="relative self-center text-base sm:text-sm"
      onToggle={() => {
        if (details.current?.open) setVersion((value) => value + 1);
      }}
    >
      <summary
        className="text-text-muted hover:text-text hover:bg-surface-muted relative flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-lg sm:min-h-0 sm:min-w-0 sm:rounded-none sm:rounded-t-lg sm:px-3 sm:py-2 sm:hover:bg-transparent [&::-webkit-details-marker]:hidden"
        aria-label={t("bell", { count: data?.unread ?? 0 })}
      >
        <Bell className="size-[1em]" aria-hidden="true" />
        {data && data.unread > 0 ? (
          <span
            aria-hidden="true"
            className="bg-danger absolute top-0 right-0 rounded-full px-1.5 text-xs text-white"
          >
            {data.unread > 99 ? "99+" : data.unread}
          </span>
        ) : null}
      </summary>
      <section
        aria-label={t("title")}
        className="border-border bg-surface fixed inset-x-4 z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] rounded-xl border p-4 shadow-lg sm:absolute sm:inset-x-auto sm:top-full sm:left-0"
      >
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="text-text-muted mt-1 text-xs">{t("hint")}</p>
        {error ? (
          <p role="alert" className="text-danger my-2 text-sm">
            {t("error")}
          </p>
        ) : null}
        {!data || loadedPage !== page ? (
          <p className="my-3 text-sm">{t("loading")}</p>
        ) : (
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={pending || data.unread === 0}
              onClick={() => markRead({ before: data.snapshotAt })}
            >
              {t("readAll")}
            </Button>
            <ul className="mt-2 max-h-[55vh] overflow-y-auto">
              {data.notifications.map((notification) => (
                <li key={notification.id} className="border-border border-t py-3 text-sm">
                  <p className={notification.read_at ? "text-text-muted" : "font-semibold"}>
                    {t("reviewSubmitted")}
                  </p>
                  <time dateTime={notification.created_at} className="text-text-muted text-xs">
                    {new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(notification.created_at))}
                  </time>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Link
                      href="/dashboard/reviews"
                      className="text-brand underline"
                      onClick={() => {
                        if (details.current) details.current.open = false;
                      }}
                    >
                      {t("review")}
                    </Link>
                    {!notification.read_at ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() => markRead({ id: notification.id })}
                      >
                        {t("read")}
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            {!data.notifications.length ? <p className="my-3 text-sm">{t("empty")}</p> : null}
            <div className="mt-2 flex justify-between">
              <Button
                variant="secondary"
                size="sm"
                disabled={page === 0 || pending}
                onClick={() => setPage((value) => value - 1)}
              >
                {t("newer")}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!data.hasMore || pending}
                onClick={() => setPage((value) => value + 1)}
              >
                {t("older")}
              </Button>
            </div>
          </>
        )}
      </section>
    </details>
  );
}
