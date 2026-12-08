"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/components/ui/cn";

export function ShareButton({
  url,
  title,
  showLabel = false,
  className,
}: {
  url: string;
  title?: string;
  showLabel?: boolean;
  className?: string;
}) {
  const t = useTranslations("trainer");
  const [copied, setCopied] = useState(false);

  async function onClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={copied ? t("linkCopied") : t("shareProfile")}
      className={cn(
        "text-text inline-flex items-center transition-colors",
        showLabel
          ? "hover:text-text-muted gap-1.5 text-sm font-medium"
          : "border-border bg-surface hover:bg-surface-muted size-9 justify-center rounded-full border",
        className,
      )}
    >
      {copied ? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className={showLabel ? "size-4" : "size-5"}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
        </svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className={showLabel ? "size-4" : "size-5"}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7.217 10.907a2.25 2.25 0 1 0 .001 2.186 2.25 2.25 0 0 0-.001-2.186Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.413 3.849a2.25 2.25 0 1 0 .94 4.392 2.25 2.25 0 0 0-.94-4.392ZM16.92 7.5a2.25 2.25 0 1 1-4.392.941 2.25 2.25 0 0 1 4.392-.94Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.41 17.655a2.25 2.25 0 1 0-.94 4.392 2.25 2.25 0 0 0 .94-4.392ZM15 12.75a2.25 2.25 0 1 1 4.392.94 2.25 2.25 0 0 1-4.392-.94Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13.41 10.907a2.25 2.25 0 1 0-2.186 0 2.25 2.25 0 0 0 2.186 0Z"
          />
        </svg>
      )}
      {showLabel ? <span className="underline underline-offset-2">{copied ? t("linkCopied") : t("shareProfile")}</span> : null}
    </button>
  );
}
