import "server-only";
import type { Locale } from "@/i18n/routing";
import { routing } from "@/i18n/routing";
import { getResendClient } from "./client";

const FROM_NAME: Record<Locale, string> = {
  en: "Cris from Fitnessmode",
  es: "Cris de Fitnessmode",
};

/** EMAIL_FROM may be "hola@example.com" or "Any Name <hola@example.com>". */
function senderAddress() {
  const raw = (process.env.EMAIL_FROM ?? "onboarding@resend.dev").trim();
  const match = /<([^>]+)>/.exec(raw);
  return (match?.[1] ?? raw).trim();
}

export function fromHeader(locale: string) {
  const name = FROM_NAME[locale as Locale] ?? FROM_NAME[routing.defaultLocale];
  return `${name} <${senderAddress()}>`;
}

/**
 * Sends a plain-text email. Never throws and never blocks the caller's
 * success path — email failures are logged only.
 */
export async function sendEmail(input: {
  to: string;
  subject: string;
  text: string;
  locale?: string;
}): Promise<boolean> {
  const resend = getResendClient();
  if (!resend) {
    console.warn("sendEmail skipped: RESEND_API_KEY not set", {
      to: input.to,
      subject: input.subject,
    });
    return false;
  }
  try {
    const { error } = await resend.emails.send({
      from: fromHeader(input.locale ?? routing.defaultLocale),
      to: input.to,
      subject: input.subject,
      text: input.text,
    });
    if (error) {
      console.error("sendEmail failed", { to: input.to, subject: input.subject, error });
      return false;
    }
    return true;
  } catch (e) {
    console.error("sendEmail threw", { to: input.to, subject: input.subject, error: e });
    return false;
  }
}
