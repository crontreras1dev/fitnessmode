"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { sendAnnouncement } from "@/app/[locale]/(dashboard)/admin/announcement-actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";

export function AnnouncementForm() {
  const t = useTranslations("adminAnnouncements");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setMessage(null);
    startTransition(async () => {
      const result = await sendAnnouncement({ subject, body });
      if (result.ok) {
        setMessage(
          t("sent", { sent: result.sent, failed: result.failed, skipped: result.skipped }),
        );
        setSubject("");
        setBody("");
      } else {
        setMessage(result.error);
      }
    });
  }

  return (
    <Card>
      <h2 className="font-semibold">{t("title")}</h2>
      <p className="text-text-muted mt-1 text-sm">{t("hint")}</p>
      <div className="mt-4 flex flex-col gap-4">
        <Field label={t("subjectLabel")}>
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={150}
            disabled={pending}
          />
        </Field>
        <Field label={t("bodyLabel")} hint={t("bodyHint")}>
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={5000}
            disabled={pending}
          />
        </Field>
        <div className="flex items-center gap-3">
          <Button onClick={submit} disabled={pending || !subject.trim() || !body.trim()}>
            {pending ? t("sending") : t("send")}
          </Button>
          {message ? <p className="text-text-muted text-sm">{message}</p> : null}
        </div>
      </div>
    </Card>
  );
}
