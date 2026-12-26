"use client";

import { useMessages, useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { useRouter } from "@/i18n/navigation";
import { termName } from "@/i18n/terms";
import type { Term } from "@/lib/db/queries";
import { Search } from "lucide-react";
import { Select } from "@/components/ui/form";
import { CityAutocomplete, type CitySuggestion } from "./city-autocomplete";

export function HeroSearch({ modalities }: { modalities: Term[] }) {
  const t = useTranslations("home");
  const messages = useMessages();
  const router = useRouter();
  const [city, setCity] = useState<CitySuggestion | null>(null);
  const [modality, setModality] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (city?.is_published && !modality) {
      router.push(`/directory/${city.slug}`);
      return;
    }
    const params = new URLSearchParams();
    if (city) params.set("city", city.slug);
    if (modality) params.set("modality", modality);
    router.push(`/search${params.size ? `?${params}` : ""}`);
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className="border-border bg-surface flex w-full flex-col gap-1 rounded-3xl border p-1.5 shadow-md transition-shadow focus-within:shadow-lg hover:shadow-lg md:flex-row md:items-center md:gap-0 md:rounded-full"
    >
      <label htmlFor="hero-city" className="sr-only">
        {t("cityLabel")}
      </label>
      <div className="hover:bg-surface-muted focus-within:bg-surface focus-within:ring-border min-w-0 flex-1 rounded-full transition-colors focus-within:ring-1">
        <CityAutocomplete
          id="hero-city"
          value={city}
          onChange={setCity}
          placeholder={t("cityPlaceholder")}
          inputClassName="border-0 bg-transparent h-12 px-5 focus:ring-0 focus:outline-none md:h-14"
        />
      </div>
      <div aria-hidden className="bg-border mx-2 hidden h-8 w-px shrink-0 md:block" />
      <label htmlFor="hero-modality" className="sr-only">
        {t("modalityLabel")}
      </label>
      <div className="hover:bg-surface-muted focus-within:bg-surface focus-within:ring-border rounded-full transition-colors focus-within:ring-1 md:w-48 md:shrink-0 md:px-1">
        <Select
          id="hero-modality"
          value={modality}
          onChange={(event) => setModality(event.target.value)}
          className="h-12 border-0 bg-transparent px-5 focus:ring-0 focus:outline-none md:h-14 md:pr-9"
        >
          <option value="">{t("anyModality")}</option>
          {modalities.map((item) => (
            <option key={item.slug} value={item.slug}>
              {termName(messages, "modalities", item)}
            </option>
          ))}
        </Select>
      </div>
      <button
        type="submit"
        className="bg-brand text-brand-foreground hover:bg-brand-strong inline-flex h-12 shrink-0 items-center justify-center gap-2 self-center rounded-full px-6 font-medium transition-colors md:ml-3 md:h-14 md:w-14 md:px-0"
      >
        <Search className="size-5" aria-hidden />
        <span className="md:sr-only">{t("findTrainers")}</span>
      </button>
    </form>
  );
}
