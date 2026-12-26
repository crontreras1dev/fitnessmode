"use client";

import { useMessages, useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { termName } from "@/i18n/terms";
import type { ProfileTier, Taxonomy } from "@/lib/db/queries";
import { storagePublicUrl } from "@/lib/gallery";
import { emptyInviteInput, type InviteFormInput } from "@/lib/validation/profile";
import {
  deleteInvite,
  removeInviteAvatar,
  removeInvitePhoto,
  saveInvite,
  uploadInviteAvatar,
  uploadInvitePhoto,
} from "@/app/[locale]/(dashboard)/admin/invite-actions";
import { CityAutocomplete, type CitySuggestion } from "@/components/search/city-autocomplete";
import { TrainerAvatar } from "@/components/trainers/trainer-avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChoiceChip, Field, Input, Textarea } from "@/components/ui/form";
import { termIcon } from "@/components/ui/term-icon";

export type InviteSummary = {
  token: string;
  email: string | null;
  displayName: string;
  tier: ProfileTier;
  claimUrl: string;
  status: "pending" | "claimed" | "expired";
  createdAt: string;
};

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTOS = 8;
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const MAX_PHOTO_SIZE = 8 * 1024 * 1024;

function ChipGroup({
  legend,
  options,
  kind,
  values,
  onToggle,
}: {
  legend: string;
  options: Taxonomy["categories"];
  kind: "modalities" | "specialties";
  values: string[];
  onToggle: (id: string) => void;
}) {
  const messages = useMessages();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => {
          const id = String(option.id);
          return (
            <ChoiceChip
              key={option.id}
              label={termName(messages, kind, option)}
              icon={termIcon(kind, option.slug)}
              value={id}
              checked={values.includes(id)}
              onChange={() => onToggle(id)}
            />
          );
        })}
      </div>
    </fieldset>
  );
}

export function InviteManager({
  taxonomy,
  invites: initialInvites,
}: {
  taxonomy: Taxonomy;
  invites: InviteSummary[];
}) {
  const t = useTranslations("adminInvites");
  const tp = useTranslations("profileForm");
  const te = useTranslations("errors");
  const messages = useMessages();
  const [draft, setDraft] = useState<InviteFormInput>(emptyInviteInput);
  const [email, setEmail] = useState("");
  const [tier, setTier] = useState<ProfileTier>("pro");
  const [city, setCity] = useState<CitySuggestion | null>(null);
  const [customMode, setCustomMode] = useState(false);
  const [created, setCreated] = useState<{ token: string; claimUrl: string } | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>();
  const [photoPaths, setPhotoPaths] = useState<string[]>([]);
  const [copied, setCopied] = useState<string>();
  const [invites, setInvites] = useState(initialInvites);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, startTransition] = useTransition();
  const avatarInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  function set<K extends keyof InviteFormInput>(key: K, value: InviteFormInput[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function toggle(key: "modalityIds" | "specialtyIds") {
    return (id: string) =>
      setDraft((current) => {
        const list = (current[key] ?? []) as string[];
        return {
          ...current,
          [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
        };
      });
  }

  function create() {
    startTransition(async () => {
      const result = await saveInvite(draft, email || undefined, tier);
      if (!result.ok) {
        setMessage({ ok: false, text: result.error });
        return;
      }
      setCreated({ token: result.token, claimUrl: result.claimUrl });
      setInvites((current) => [
        {
          token: result.token,
          email: email || null,
          displayName: draft.displayName || t("untitled"),
          tier,
          claimUrl: result.claimUrl,
          status: "pending" as const,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ]);
      setMessage({ ok: true, text: t("created") });
    });
  }

  function copy(link: string, key: string) {
    navigator.clipboard.writeText(link).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(undefined), 2000);
    });
  }

  function pickAvatar(file?: File) {
    if (!file || !created) return;
    if (!PHOTO_TYPES.includes(file.type) || file.size > MAX_AVATAR_SIZE) {
      setMessage({ ok: false, text: te("savePhoto") });
      return;
    }
    startTransition(async () => {
      const data = new FormData();
      data.append("file", file);
      const result = await uploadInviteAvatar(created.token, data);
      if (!result.ok) {
        setMessage({ ok: false, text: result.error });
        return;
      }
      setAvatarUrl(`${storagePublicUrl("avatars", result.path)}?v=${Date.now()}`);
      if (avatarInput.current) avatarInput.current.value = "";
      setMessage({ ok: true, text: t("photoSaved") });
    });
  }

  function pickPhoto(files: FileList | null) {
    if (!files?.length || !created) return;
    startTransition(async () => {
      for (const file of Array.from(files)) {
        if (
          photoPaths.length >= MAX_PHOTOS ||
          !PHOTO_TYPES.includes(file.type) ||
          file.size > MAX_PHOTO_SIZE
        ) {
          continue;
        }
        const data = new FormData();
        data.append("file", file);
        const result = await uploadInvitePhoto(created.token, data);
        if (result.ok) setPhotoPaths((current) => [...current, result.path]);
      }
      if (photoInput.current) photoInput.current.value = "";
    });
  }

  function removePhoto(path: string) {
    if (!created) return;
    startTransition(async () => {
      const result = await removeInvitePhoto(created.token, path);
      if (result.ok) setPhotoPaths((current) => current.filter((item) => item !== path));
    });
  }

  function removeAvatar() {
    if (!created) return;
    startTransition(async () => {
      const result = await removeInviteAvatar(created.token);
      if (result.ok) setAvatarUrl(undefined);
    });
  }

  function removeInvite(token: string) {
    startTransition(async () => {
      const result = await deleteInvite(token);
      if (result.ok) setInvites((current) => current.filter((item) => item.token !== token));
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-text-muted mt-1 text-sm">{t("subtitle")}</p>
        <div className="mt-5 flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={tp("yourName")} htmlFor="inv-displayName">
              <Input
                id="inv-displayName"
                value={draft.displayName ?? ""}
                onChange={(e) => set("displayName", e.target.value)}
              />
            </Field>
            <Field label={t("emailLabel")} htmlFor="inv-email" hint={t("emailHint")}>
              <Input
                id="inv-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
          </div>
          <Field label={tp("city")} htmlFor="inv-city">
            {customMode ? (
              <Input
                id="inv-city"
                placeholder={tp("customLocationPlaceholder")}
                maxLength={120}
                value={draft.customLocation ?? ""}
                onChange={(e) => set("customLocation", e.target.value)}
              />
            ) : (
              <CityAutocomplete
                id="inv-city"
                value={city}
                placeholder={tp("cityPlaceholder")}
                onChange={(next) => {
                  setCity(next);
                  set("cityId", next?.id ?? 0);
                }}
              />
            )}
            <button
              type="button"
              className="text-brand mt-1.5 self-start text-sm font-medium hover:underline"
              onClick={() => {
                setCustomMode(!customMode);
                setCity(null);
                set("cityId", 0);
                set("customLocation", "");
              }}
            >
              {customMode ? tp("chooseListedCity") : tp("cityNotListed")}
            </button>
          </Field>
          <Field label={tp("headline")} htmlFor="inv-headline" hint={tp("headlineHint")}>
            <Input
              id="inv-headline"
              maxLength={120}
              value={draft.headline ?? ""}
              onChange={(e) => set("headline", e.target.value)}
            />
          </Field>
          <Field label={tp("bio")} htmlFor="inv-bio" hint={t("optionalHint")}>
            <Textarea
              id="inv-bio"
              maxLength={1500}
              value={draft.bio ?? ""}
              onChange={(e) => set("bio", e.target.value)}
            />
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">{tp("categoryLegend")}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {taxonomy.categories.map((option) => (
                <ChoiceChip
                  key={option.id}
                  label={termName(messages, "categories", option)}
                  icon={termIcon("categories", option.slug)}
                  value={String(option.id)}
                  checked={draft.categoryId === option.id}
                  onChange={() => set("categoryId", option.id)}
                />
              ))}
            </div>
          </fieldset>
          <ChipGroup
            legend={tp("modalityLegend")}
            options={taxonomy.modalities}
            kind="modalities"
            values={(draft.modalityIds ?? []) as string[]}
            onToggle={toggle("modalityIds")}
          />
          <ChipGroup
            legend={tp("specialtyLegend")}
            options={taxonomy.specialties}
            kind="specialties"
            values={(draft.specialtyIds ?? []) as string[]}
            onToggle={toggle("specialtyIds")}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium">{tp("rateLegend")}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Input
                aria-label={tp("minRate")}
                placeholder={tp("min")}
                inputMode="numeric"
                value={draft.rateMin ?? ""}
                onChange={(e) => set("rateMin", e.target.value)}
              />
              <Input
                aria-label={tp("maxRate")}
                placeholder={tp("max")}
                inputMode="numeric"
                value={draft.rateMax ?? ""}
                onChange={(e) => set("rateMax", e.target.value)}
              />
            </div>
          </fieldset>
          <label className="flex items-start gap-3 text-sm font-medium">
            <input
              type="checkbox"
              className="border-border accent-brand mt-0.5 size-4"
              checked={draft.trialSession ?? false}
              onChange={(e) => set("trialSession", e.target.checked)}
            />
            <span>
              {tp("trialSession")}
              <span className="text-text-muted block text-xs font-normal">
                {tp("trialSessionHint")}
              </span>
            </span>
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Instagram" htmlFor="inv-instagram" hint={tp("handleHint")}>
              <Input
                id="inv-instagram"
                placeholder={tp("handlePlaceholder")}
                value={draft.instagramUrl ?? ""}
                onChange={(e) => set("instagramUrl", e.target.value)}
              />
            </Field>
            <Field label="TikTok" htmlFor="inv-tiktok" hint={tp("handleHint")}>
              <Input
                id="inv-tiktok"
                placeholder={tp("handlePlaceholder")}
                value={draft.tiktokUrl ?? ""}
                onChange={(e) => set("tiktokUrl", e.target.value)}
              />
            </Field>
            <Field label="Facebook" htmlFor="inv-facebook" hint={tp("handleHint")}>
              <Input
                id="inv-facebook"
                placeholder={tp("handlePlaceholder")}
                value={draft.facebookUrl ?? ""}
                onChange={(e) => set("facebookUrl", e.target.value)}
              />
            </Field>
            <Field label="YouTube" htmlFor="inv-youtube" hint={tp("handleHint")}>
              <Input
                id="inv-youtube"
                placeholder={tp("handlePlaceholder")}
                value={draft.youtubeUrl ?? ""}
                onChange={(e) => set("youtubeUrl", e.target.value)}
              />
            </Field>
            <Field label="LinkedIn" htmlFor="inv-linkedin" hint={tp("handleHint")}>
              <Input
                id="inv-linkedin"
                placeholder={tp("handlePlaceholder")}
                value={draft.linkedinUrl ?? ""}
                onChange={(e) => set("linkedinUrl", e.target.value)}
              />
            </Field>
            <Field label={tp("website")} htmlFor="inv-website">
              <Input
                id="inv-website"
                placeholder={tp("websitePlaceholder")}
                value={draft.websiteUrl ?? ""}
                onChange={(e) => set("websiteUrl", e.target.value)}
              />
            </Field>
            <Field label={tp("whatsapp")} htmlFor="inv-whatsapp">
              <Input
                id="inv-whatsapp"
                type="tel"
                placeholder="+34600111222"
                value={draft.whatsapp ?? ""}
                onChange={(e) => set("whatsapp", e.target.value)}
              />
            </Field>
            <Field label={tp("phone")} htmlFor="inv-phone">
              <Input
                id="inv-phone"
                type="tel"
                placeholder="+34600111222"
                value={draft.phone ?? ""}
                onChange={(e) => set("phone", e.target.value)}
              />
            </Field>
          </div>
          <Field label={t("tierLabel")} htmlFor="inv-tier" hint={t("tierHint")}>
            <select
              id="inv-tier"
              className="border-border bg-surface h-11 w-full rounded-xl border px-3.5 text-sm"
              value={tier}
              onChange={(e) => setTier(e.target.value as ProfileTier)}
            >
              <option value="pro">Pro</option>
              <option value="free">Free</option>
            </select>
          </Field>
        </div>

        {created ? (
          <div className="border-border mt-6 flex flex-col gap-5 border-t pt-5">
            <Field label={t("claimLinkLabel")} htmlFor="inv-claim-url">
              <div className="flex gap-2">
                <Input id="inv-claim-url" readOnly value={created.claimUrl} />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => copy(created.claimUrl, "new")}
                >
                  {copied === "new" ? t("copied") : t("copyLink")}
                </Button>
              </div>
            </Field>
            <div className="flex items-center gap-4">
              <TrainerAvatar
                name={draft.displayName || "?"}
                avatarUrl={avatarUrl ?? null}
                size="lg"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => avatarInput.current?.click()}
                  disabled={pending}
                >
                  {t("uploadAvatar")}
                </Button>
                {avatarUrl ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={removeAvatar}
                    disabled={pending}
                  >
                    {t("remove")}
                  </Button>
                ) : null}
              </div>
              <input
                ref={avatarInput}
                type="file"
                accept={PHOTO_TYPES.join(",")}
                className="sr-only"
                onChange={(e) => pickAvatar(e.target.files?.[0])}
              />
            </div>
            <div>
              <p className="text-sm font-medium">{t("gallery")}</p>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {photoPaths.map((path) => (
                  <div key={path} className="group relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={storagePublicUrl("gallery", path)}
                      alt=""
                      className="border-border aspect-square w-full rounded-xl border object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(path)}
                      disabled={pending}
                      className="bg-surface text-danger border-border absolute top-1.5 right-1.5 rounded-xl border px-2 py-0.5 text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                    >
                      {t("remove")}
                    </button>
                  </div>
                ))}
                {photoPaths.length < MAX_PHOTOS ? (
                  <button
                    type="button"
                    onClick={() => photoInput.current?.click()}
                    disabled={pending}
                    className="border-border text-text-muted hover:border-brand hover:text-brand aspect-square w-full rounded-xl border border-dashed text-sm font-medium transition-colors"
                  >
                    {pending ? t("uploading") : t("addPhotos")}
                  </button>
                ) : null}
              </div>
              <input
                ref={photoInput}
                type="file"
                accept={PHOTO_TYPES.join(",")}
                multiple
                className="sr-only"
                onChange={(e) => pickPhoto(e.target.files)}
              />
            </div>
          </div>
        ) : null}

        {message ? (
          <p role="status" className={`mt-4 text-sm ${message.ok ? "text-brand" : "text-danger"}`}>
            {message.text}
          </p>
        ) : null}
        <div className="mt-5">
          <Button onClick={create} size="lg" disabled={pending || Boolean(created)}>
            {pending ? t("creating") : t("createInvite")}
          </Button>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">{t("invitesTitle")}</h2>
        {invites.length ? (
          <ul className="mt-4 flex flex-col gap-3">
            {invites.map((invite) => (
              <li
                key={invite.token}
                className="border-border flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
              >
                <div>
                  <p className="font-medium">{invite.displayName}</p>
                  <p className="text-text-muted text-sm">
                    {[invite.email, t(`status.${invite.status}`), invite.tier]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {invite.status === "pending" ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => copy(invite.claimUrl, invite.token)}
                    >
                      {copied === invite.token ? t("copied") : t("copyLink")}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => removeInvite(invite.token)}
                  >
                    {t("deleteInvite")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-text-muted mt-3 text-sm">{t("empty")}</p>
        )}
      </Card>
    </div>
  );
}
