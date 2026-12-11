import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { finalizePendingProfile } from "@/lib/db/profile-mutations";
import { createClient } from "@/lib/supabase/server";

/** Origin the browser actually used, so session cookies and the redirect share a host. */
function requestOrigin(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return request.nextUrl.origin;
  const proto =
    request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}

/**
 * Magic-link landing. Supports both the token_hash email template (works across devices)
 * and the PKCE `code` flow.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = requestOrigin(request);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const source = searchParams.get("source");
  const nextParam = searchParams.get("next") ?? "/dashboard";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";

  const supabase = await createClient();
  let error: unknown = null;
  if (tokenHash && type) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }));
  } else if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  } else {
    error = new Error("Missing token");
  }
  if (error) {
    const errorType = source === "google" ? "oauth" : "link";
    const errorPath = next === "/signup" ? "/signup?error=oauth" : `/login?error=${errorType}`;
    return NextResponse.redirect(new URL(errorPath, origin));
  }

  try {
    const result = await finalizePendingProfile(supabase);
    if (result === "missing") {
      // Claim links land back on /claim/<token>: the profile doesn't exist
      // yet by design — it's materialized when the trainer activates the
      // invite. Everywhere else, a verified user with nothing pending goes to
      // the wizard (the normal first-OAuth-sign-in landing).
      const fallback = next.includes("/claim/") ? next : "/signup";
      return NextResponse.redirect(new URL(fallback, origin));
    }
    if (result === "invalid") {
      return NextResponse.redirect(new URL("/signup?error=profile", origin));
    }
    if (result === "created") return NextResponse.redirect(new URL("/dashboard?welcome=1", origin));
  } catch (e) {
    console.error("auth callback: profile creation failed", e);
    return NextResponse.redirect(new URL("/signup?error=profile", origin));
  }
  return NextResponse.redirect(new URL(next, origin));
}
