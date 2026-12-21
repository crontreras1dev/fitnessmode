import "server-only";
import { Resend } from "resend";

let client: Resend | null | undefined;

/** Resend client; null when RESEND_API_KEY is unset (local dev without email). */
export function getResendClient() {
  if (client === undefined) {
    const key = process.env.RESEND_API_KEY;
    client = key ? new Resend(key) : null;
  }
  return client;
}
