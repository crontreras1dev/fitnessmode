import { Ban, Clock } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";

/** Shown instead of stats/reviews when the trainer profile isn't published. */
export async function StatusGate({ status }: { status: "pending" | "active" | "suspended" }) {
  const t = await getTranslations("dashboard");
  const Icon = status === "suspended" ? Ban : Clock;
  return (
    <Card className="flex flex-col items-start gap-3">
      <Icon className="text-text-muted size-6" aria-hidden="true" />
      <p className="text-text-muted">{t(`statusGate.${status}`)}</p>
    </Card>
  );
}
