"use client";

import { Ban, CircleCheck, Clock, Crown, User } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setProfileStatus } from "@/app/[locale]/(dashboard)/admin/actions";
import { Link } from "@/i18n/navigation";
import type { Database } from "@/lib/db/types";
import { trainerProfilePath } from "@/lib/seo/site";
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
  const locale = useLocale();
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
    <Card className="flex flex-col gap-3">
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
  if (!profiles.length) {
    return <p className="text-text-muted">{t("empty")}</p>;
  }
  return (
    <div className="flex flex-col gap-4">
      {profiles.map((profile) => (
        <ModerationCard key={profile.id} profile={profile} />
      ))}
    </div>
  );
}
