import type { Database } from "@/lib/db/types";

type ProfileStatus = Database["public"]["Enums"]["profile_status"];

/** next-intl translator bound to the "emails" namespace. */
export type EmailTranslator = (
  key: string,
  values?: Record<string, string | number | Date>,
) => string;

export type EmailTemplate = { subject: string; text: string };

export function welcomeEmail(t: EmailTranslator, name: string): EmailTemplate {
  return { subject: t("welcome.subject", { name }), text: t("welcome.body", { name }) };
}

export function giftClaimedEmail(t: EmailTranslator, name: string): EmailTemplate {
  return { subject: t("giftClaimed.subject", { name }), text: t("giftClaimed.body", { name }) };
}

export function statusEmail(
  t: EmailTranslator,
  name: string,
  status: ProfileStatus,
  note?: string,
): EmailTemplate {
  const trimmed = note?.trim();
  return {
    subject: t(`status.${status}.subject`, { name }),
    text:
      t(`status.${status}.body`, { name }) + (trimmed ? t("status.note", { note: trimmed }) : ""),
  };
}

export function accountDeletedEmail(t: EmailTranslator, name: string): EmailTemplate {
  return { subject: t("deleted.subject", { name }), text: t("deleted.body", { name }) };
}

export function announcementEmail(
  t: EmailTranslator,
  name: string,
  subject: string,
  body: string,
  unsubscribeUrl?: string,
): EmailTemplate {
  return {
    subject: subject.trim(),
    text:
      `${t("announcement.greeting", { name })}\n\n${body.trim()}\n\n${t("signoff")}` +
      (unsubscribeUrl ? `\n\n${t("announcement.unsubscribe", { url: unsubscribeUrl })}` : ""),
  };
}
