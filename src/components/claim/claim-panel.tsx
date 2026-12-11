"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { claimInviteAction, sendClaimLink } from "@/app/[locale]/(public)/claim/actions";
import type { ClaimFormInput } from "@/lib/validation/profile";
import { CityAutocomplete, type CitySuggestion } from "@/components/search/city-autocomplete";
import { TrainerAvatar } from "@/components/trainers/trainer-avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";

type Props = {
  token: string;
  isLoggedIn: boolean;
  hasProfile: boolean;
  email: string | null;
  displayName: string;
  headline: string;
  cityName: string | null;
  avatarUrl: string | null;
  photoUrls: string[];
  initialBasics: { displayName: string; cityId: number; customLocation: string };
};

export function ClaimPanel({
  token,
  isLoggedIn,
  hasProfile,
  email: initialEmail,
  displayName,
  headline,
  cityName,
  avatarUrl,
  photoUrls,
  initialBasics,
}: Props) {
  const t = useTranslations("claim");
  const tp = useTranslations("profileForm");
  const [email, setEmail] = useState(initialEmail ?? "");
  const [basics, setBasics] = useState<ClaimFormInput>(initialBasics);
  const [city, setCity] = useState<CitySuggestion | null>(null);
  const [sent, setSent] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const needsBasics =
    !initialBasics.displayName || (!initialBasics.cityId && !initialBasics.customLocation);

  function sendLink() {
    startTransition(async () => {
      const result = await sendClaimLink(token, email);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(undefined);
      setSent(result.email);
    });
  }

  function activate() {
    startTransition(async () => {
      const result = await claimInviteAction(token, basics);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col items-center gap-4 text-center">
        <TrainerAvatar name={displayName || "?"} avatarUrl={avatarUrl} size="lg" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          {displayName ? <p className="mt-1 text-lg font-medium">{displayName}</p> : null}
          {headline ? <p className="text-text-muted mt-1">{headline}</p> : null}
          {cityName ? <p className="text-text-muted text-sm">{cityName}</p> : null}
        </div>
        {photoUrls.length ? (
          <div className="grid w-full grid-cols-3 gap-2">
            {photoUrls.slice(0, 6).map((url) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={url}
                src={url}
                alt=""
                className="border-border aspect-square w-full rounded-xl border object-cover"
              />
            ))}
          </div>
        ) : null}
        <p className="text-text-muted text-sm">{t("subtitle")}</p>
      </Card>

      <Card className="flex flex-col gap-4">
        {hasProfile ? (
          <p className="text-text-muted">{t("alreadyHaveProfile")}</p>
        ) : sent ? (
          <div role="status" className="flex flex-col gap-1">
            <h2 className="font-semibold">{t("checkInbox")}</h2>
            <p className="text-text-muted text-sm">{t("sentTo", { email: sent })}</p>
          </div>
        ) : isLoggedIn ? (
          <>
            {needsBasics ? (
              <div className="flex flex-col gap-4">
                <p className="text-text-muted text-sm">{t("missingInfo")}</p>
                {!initialBasics.displayName ? (
                  <Field label={tp("yourName")} htmlFor="claim-name">
                    <Input
                      id="claim-name"
                      autoComplete="name"
                      value={basics.displayName ?? ""}
                      onChange={(e) =>
                        setBasics((current) => ({ ...current, displayName: e.target.value }))
                      }
                    />
                  </Field>
                ) : null}
                {!initialBasics.cityId && !initialBasics.customLocation ? (
                  <Field label={tp("city")} htmlFor="claim-city">
                    <CityAutocomplete
                      id="claim-city"
                      value={city}
                      placeholder={tp("cityPlaceholder")}
                      onChange={(next) => {
                        setCity(next);
                        setBasics((current) => ({ ...current, cityId: next?.id ?? 0 }));
                      }}
                    />
                  </Field>
                ) : null}
              </div>
            ) : null}
            <Button size="lg" onClick={activate} disabled={pending}>
              {pending ? t("activating") : t("activate")}
            </Button>
          </>
        ) : (
          <>
            <Field label={t("emailLabel")} htmlFor="claim-email">
              <Input
                id="claim-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Button size="lg" onClick={sendLink} disabled={pending}>
              {t("sendLink")}
            </Button>
          </>
        )}
        {error ? (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        ) : null}
      </Card>
    </div>
  );
}
