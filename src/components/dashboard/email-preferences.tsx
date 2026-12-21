"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { setEmailOptOut } from "@/app/[locale]/(dashboard)/dashboard/profile/actions";
import { Card } from "@/components/ui/card";

export function EmailPreferences({ optedOut }: { optedOut: boolean }) {
  const t = useTranslations("emailPrefs");
  const [receive, setReceive] = useState(!optedOut);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !receive;
    setReceive(next);
    setSaved(false);
    startTransition(async () => {
      const result = await setEmailOptOut(!next);
      if (result.ok) setSaved(true);
      else setReceive(!next); // revert on failure
    });
  }

  return (
    <Card>
      <h2 className="font-semibold">{t("title")}</h2>
      <p className="text-text-muted mt-1 text-sm">{t("body")}</p>
      <label className="mt-4 flex items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          checked={receive}
          onChange={toggle}
          disabled={pending}
          className="accent-brand size-4"
        />
        {pending ? t("saving") : t("receive")}
      </label>
      {saved ? <p className="text-text-muted mt-2 text-sm">{t("saved")}</p> : null}
    </Card>
  );
}
