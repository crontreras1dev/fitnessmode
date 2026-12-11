import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getClaimableInvite, isInviteToken } from "@/lib/db/invites";
import { getCities } from "@/lib/db/queries";
import { storagePublicUrl } from "@/lib/gallery";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ClaimPanel } from "@/components/claim/claim-panel";
import { Card } from "@/components/ui/card";

type Props = { params: Promise<{ locale: string; token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "claim" });
  return { title: t("metaTitle"), robots: { index: false } };
}

export default async function ClaimPage({ params }: Props) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("claim");

  const admin = isInviteToken(token) ? createAdminClient() : null;
  const invite = admin ? await getClaimableInvite(admin, token) : null;

  if (!invite) {
    return (
      <main className="mx-auto w-full max-w-xl px-4 py-12">
        <Card className="flex flex-col gap-2 text-center">
          <h1 className="text-xl font-semibold">{t("invalidTitle")}</h1>
          <p className="text-text-muted">{t("invalidBody")}</p>
        </Card>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let hasProfile = false;
  if (user) {
    const { data } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
    hasProfile = Boolean(data);
  }

  const draft = invite.draft;
  const city = draft.cityId ? (await getCities()).find((item) => item.id === draft.cityId) : null;

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-12">
      <ClaimPanel
        token={invite.token}
        isLoggedIn={Boolean(user)}
        hasProfile={hasProfile}
        email={invite.email}
        displayName={draft.displayName}
        headline={draft.headline}
        cityName={city?.name ?? draft.customLocation}
        avatarUrl={invite.avatarPath ? storagePublicUrl("avatars", invite.avatarPath) : null}
        photoUrls={invite.photoPaths.map((path) => storagePublicUrl("gallery", path))}
        initialBasics={{
          displayName: draft.displayName,
          cityId: draft.cityId,
          customLocation: draft.customLocation,
        }}
      />
    </main>
  );
}
