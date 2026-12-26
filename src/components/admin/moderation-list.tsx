"use client";

import { Ban, CircleCheck, Clock, Crown, User } from "lucide-react";
import { useLocale, useMessages, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setProfileStatus } from "@/app/[locale]/(dashboard)/admin/actions";
import { Link } from "@/i18n/navigation";
import { termName } from "@/i18n/terms";
import type { Database } from "@/lib/db/types";
import { trainerProfilePath } from "@/lib/seo/site";
import { filterModerationProfiles, type StatusFilter, type DateOrder } from "@/lib/moderation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TrainerAvatar } from "@/components/trainers/trainer-avatar";

type ProfileStatus = Database["public"]["Enums"]["profile_status"];

export type AdminProfile = {
  id: string;
  slug: string;
  display_name: string;
  headline: string | null;
  avatar_url: string | null;
  status: ProfileStatus;
  tier: Database["public"]["Enums"]["profile_tier"];
  moderation_note: string | null;
  created_at: string;
  city: { slug: string; name: string } | null;
  category: { id: number; slug: string; name: string } | null;
};

const statusTone: Record<ProfileStatus, "brand" | "amber" | "danger"> = {
  active: "brand",
  pending: "amber",
  suspended: "danger",
};

const statusIcon: Record<ProfileStatus, typeof CircleCheck> = {
  active: CircleCheck,
  pending: Clock,
  suspended: Ban,
};

function ModerationCard({ profile }: { profile: AdminProfile }) {
  const t = useTranslations("admin");
  const td = useTranslations("dashboard");
  const ta = useTranslations("adminAnalytics");
  const locale = useLocale();
  const messages = useMessages();
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState(profile.moderation_note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function act(status: ProfileStatus, withNote?: string) {
    setError(null);
    startTransition(async () => {
      const result = await setProfileStatus(profile.id, status, withNote);
      if (!result.ok) setError(result.error);
      else setNoteOpen(false);
    });
  }

  return (
    <Card id={`profile-${profile.id}`} className="flex scroll-mt-4 flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <TrainerAvatar name={profile.display_name} avatarUrl={profile.avatar_url} />
          <div className="min-w-0">
            <p className="truncate font-medium">{profile.display_name}</p>
            <p className="text-text-muted truncate text-sm">
              {profile.city?.name ?? "—"} · {profile.slug}
            </p>
            {profile.headline ? (
              <p className="text-text-muted mt-0.5 line-clamp-1 text-sm">{profile.headline}</p>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
          <Badge
            tone={statusTone[profile.status]}
            icon={statusIcon[profile.status]}
            className="capitalize"
          >
            {td(`status.${profile.status}`)}
          </Badge>
          {profile.category ? (
            <Badge tone="neutral">{termName(messages, "categories", profile.category)}</Badge>
          ) : null}
          <Badge
            tone={profile.tier === "pro" ? "pro" : "neutral"}
            icon={profile.tier === "pro" ? Crown : User}
            className="uppercase"
          >
            {td(`tier.${profile.tier}`)}
          </Badge>
        </div>
      </div>
      {profile.moderation_note ? (
        <p className="border-border bg-surface-muted rounded-lg border px-3 py-2 text-sm">
          {t("noteLabel")}: {profile.moderation_note}
        </p>
      ) : null}
      {noteOpen ? (
        <div className="flex flex-col gap-2">
          <textarea
            className="border-border bg-surface focus:border-brand min-h-20 w-full rounded-lg border px-3 py-2 text-sm outline-none"
            placeholder={t("notePlaceholder")}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <div className="flex gap-2">
            <Button
              variant="danger"
              size="sm"
              disabled={pending}
              onClick={() => act("suspended", note)}
            >
              {t("confirmSuspend")}
            </Button>
            <Button variant="ghost" size="sm" disabled={pending} onClick={() => setNoteOpen(false)}>
              {t("cancel")}
            </Button>
          </div>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {profile.status !== "active" ? (
          <Button size="sm" disabled={pending} onClick={() => act("active")}>
            {t("approve")}
          </Button>
        ) : null}
        {profile.status !== "suspended" ? (
          <Button
            variant="danger"
            size="sm"
            disabled={pending}
            onClick={() => setNoteOpen((open) => !open)}
          >
            {t("suspend")}
          </Button>
        ) : null}
        {profile.status !== "pending" ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => act("pending", note)}
          >
            {t("backToPending")}
          </Button>
        ) : null}
        <Link href={`/admin/analytics/${profile.id}`} className="text-brand text-sm underline">
          {ta("view")}
        </Link>
        <Link
          href={trainerProfilePath(profile)}
          className="text-text-muted hover:text-text ml-auto text-sm underline"
          locale={locale}
        >
          {t("preview")}
        </Link>
      </div>
    </Card>
  );
}

export function ModerationList({ profiles }: { profiles: AdminProfile[] }) {
  const t = useTranslations("admin");
  const td = useTranslations("dashboard");
  const [status, setStatus] = useState<StatusFilter>("pending");
  const [order, setOrder] = useState<DateOrder>("oldest");
  const filtered = filterModerationProfiles(profiles, status, order);
  const selectClass =
    "border-border bg-surface text-text focus:border-brand rounded-lg border px-3 py-2 text-sm";
  return (
    <section className="flex flex-col gap-4" aria-label={t("title")}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-xl font-semibold">{t("title")}</h2>
        <div className="ml-auto flex flex-wrap gap-3">
          <label className="flex flex-col gap-1 text-sm">
            {t("filterStatus")}
            <select
              className={selectClass}
              value={status}
              onChange={(event) => setStatus(event.target.value as StatusFilter)}
            >
              <option value="all">{t("allStatuses")}</option>
              {(["pending", "active", "suspended"] as const).map((value) => (
                <option key={value} value={value}>
                  {td(`status.${value}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t("sortBy")}
            <select
              className={selectClass}
              value={order}
              onChange={(event) => setOrder(event.target.value as DateOrder)}
            >
              <option value="newest">{t("newestFirst")}</option>
              <option value="oldest">{t("oldestFirst")}</option>
            </select>
          </label>
        </div>
      </div>
      <p role="status" className="text-text-muted text-sm">
        {t("matchingProfiles", { count: filtered.length })}
      </p>
      {filtered.map((profile) => (
        <ModerationCard key={profile.id} profile={profile} />
      ))}
      {!filtered.length ? (
        <p className="text-text-muted">{t(profiles.length ? "noMatches" : "empty")}</p>
      ) : null}
    </section>
  );
}
