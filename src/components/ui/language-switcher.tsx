"use client";

import { Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "./cn";

const STORAGE_KEY = "fitnessmode-locale";

const LANGUAGES: { code: "en" | "es"; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
];

export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations("header");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function switchTo(next: "en" | "es") {
    setOpen(false);
    if (next === locale) return;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage unavailable (private mode): the middleware cookie still remembers.
    }
    router.replace(pathname, { locale: next });
  }

  return (
    <div ref={rootRef} className={cn("relative shrink-0", className)}>
      <button
        type="button"
        aria-label={t("switchLanguage")}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="border-border bg-surface text-text hover:shadow-md flex size-10 items-center justify-center rounded-full border transition-shadow"
      >
        <Globe className="size-4" aria-hidden />
      </button>
      {open ? (
        <ul
          role="menu"
          aria-label={t("switchLanguage")}
          className="border-border bg-surface absolute right-0 top-full z-50 mt-2 min-w-40 overflow-hidden rounded-2xl border p-1.5 shadow-lg"
        >
          {LANGUAGES.map(({ code, label }) => (
            <li key={code} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={locale === code}
                onClick={() => switchTo(code)}
                className={cn(
                  "hover:bg-surface-muted flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                  locale === code ? "text-text font-semibold" : "text-text-muted",
                )}
              >
                {label}
                <span className="text-text-muted text-xs uppercase">{code}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
