"use server";

import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { routing } from "@/i18n/routing";
import { requireAdmin } from "@/lib/admin";
import { sendEmail } from "@/lib/email/send";
import { announcementEmail } from "@/lib/email/templates";
import { unsubscribeUrl } from "@/lib/email/unsubscribe";

const schema = z
  .object({
    subject: z.string().trim().min(3).max(150),
    body: z.string().trim().min(10).max(5000),
  })
  .strict();

const BATCH_SIZE = 10;

export type AnnouncementResult =
  { ok: true; sent: number; failed: number; skipped: number } | { ok: false; error: string };

/** Sends a plain-text announcement to every trainer auth user, in batches. */
export async function sendAnnouncement(input: {
  subject: string;
  body: string;
}): Promise<AnnouncementResult> {
  const t = await getTranslations("errors");
  const ctx = await requireAdmin();
  if (!ctx) return { ok: false, error: t("notAuthorized") };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t("reviewFields") };

  const { admin } = ctx;
  const names = new Map<string, string>();
  const optedOut = new Set<string>();
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin
      .from("profiles")
      .select("id, display_name, email_opt_out_at")
      .range(offset, offset + 999);
    if (error) return { ok: false, error: t("sendAnnouncement") };
    for (const row of data) {
      names.set(row.id, row.display_name);
      if (row.email_opt_out_at) optedOut.add(row.id);
    }
    if (data.length < 1000) break;
  }

  const recipients: { email: string; name: string; id: string }[] = [];
  let skipped = 0;
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return { ok: false, error: t("sendAnnouncement") };
    for (const user of data.users) {
      if (user.email && names.has(user.id)) {
        if (optedOut.has(user.id)) skipped++;
        else recipients.push({ email: user.email, name: names.get(user.id)!, id: user.id });
      }
    }
    if (data.users.length < 1000) break;
  }

  const te = await getTranslations({ locale: routing.defaultLocale, namespace: "emails" });
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const results = await Promise.all(
      recipients.slice(i, i + BATCH_SIZE).map((recipient) => {
        const mail = announcementEmail(
          te,
          recipient.name,
          parsed.data.subject,
          parsed.data.body,
          unsubscribeUrl(recipient.id, routing.defaultLocale),
        );
        return sendEmail({ to: recipient.email, locale: routing.defaultLocale, ...mail });
      }),
    );
    for (const ok of results) {
      if (ok) sent++;
      else failed++;
    }
  }
  return { ok: true, sent, failed, skipped };
}
