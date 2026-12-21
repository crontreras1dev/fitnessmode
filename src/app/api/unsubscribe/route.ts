import { type NextRequest, NextResponse } from "next/server";
import { verifyUnsubscribeToken } from "@/lib/email/unsubscribe";
import { createAdminClient } from "@/lib/supabase/admin";

function html(title: string, body: string) {
  return new NextResponse(
    `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head>` +
      `<body style="font-family:system-ui;display:flex;justify-content:center;padding:4rem">` +
      `<main style="max-width:28rem"><h1>${title}</h1><p>${body}</p></main></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

const COPY = {
  ok: {
    title: "You're unsubscribed — Te diste de baja",
    body: "You'll no longer receive update emails from FitnessMode. Account emails (welcome, status, deletion) are not affected.<br><br>Ya no recibirás correos de novedades de FitnessMode. Los correos de tu cuenta (bienvenida, estado, eliminación) no se ven afectados.",
  },
  bad: {
    title: "Invalid link — Enlace no válido",
    body: "This unsubscribe link is invalid or has expired.<br><br>Este enlace de baja no es válido o ha caducado.",
  },
};

export async function GET(request: NextRequest) {
  const u = request.nextUrl.searchParams.get("u") ?? "";
  const t = request.nextUrl.searchParams.get("t") ?? "";
  const valid = /^[0-9a-f-]{36}$/i.test(u) && verifyUnsubscribeToken(u, t);
  const admin = valid ? createAdminClient() : null;
  if (!admin) return html(COPY.bad.title, COPY.bad.body);

  const { error } = await admin
    .from("profiles")
    .update({ email_opt_out_at: new Date().toISOString() })
    .eq("id", u);
  if (error) {
    console.error("unsubscribe failed", { u, error });
    return html(COPY.bad.title, COPY.bad.body);
  }
  return html(COPY.ok.title, COPY.ok.body);
}
