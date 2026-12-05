"use client";

import type { ReactNode } from "react";
import { trackOutboundClick } from "@/lib/analytics/client";
import type { ClickTarget } from "@/lib/validation/track";
import { cn } from "@/components/ui/cn";
import type { TrainerCta } from "./trainer-cta-buttons";

type SocialTarget = Extract<
  ClickTarget,
  "instagram" | "tiktok" | "facebook" | "youtube" | "linkedin" | "website"
>;

const iconProps = {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "size-5",
  "aria-hidden": true,
} as const;

const icons: Record<SocialTarget, ReactNode> = {
  instagram: (
    <svg {...iconProps}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </svg>
  ),
  tiktok: (
    <svg {...iconProps}>
      <path d="M14.5 4v10.25a3.75 3.75 0 1 1-3.75-3.75" />
      <path d="M14.5 4c0 3.2 2.1 5 5.25 5" />
    </svg>
  ),
  facebook: (
    <svg {...iconProps}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  ),
  youtube: (
    <svg {...iconProps}>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </svg>
  ),
  linkedin: (
    <svg {...iconProps}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  ),
  website: (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.7 2.6 4 5.6 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.6-4-9s1.3-6.4 4-9Z" />
    </svg>
  ),
};

function isSocialLink(cta: TrainerCta): cta is TrainerCta & { target: SocialTarget } {
  return cta.target in icons;
}

export function TrainerSocialLinks({
  profileId,
  links,
  className,
}: {
  profileId: string;
  links: TrainerCta[];
  className?: string;
}) {
  const social = links.filter(isSocialLink);
  if (!social.length) return null;
  return (
    <div className={cn("flex items-center gap-1", className)}>
      {social.map((link) => (
        <a
          key={link.target}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label={link.label}
          onClick={() => trackOutboundClick(profileId, link.target)}
          className="border-border bg-surface text-text hover:bg-surface-muted inline-flex size-9 items-center justify-center rounded-xl border transition-colors"
        >
          {icons[link.target]}
        </a>
      ))}
    </div>
  );
}
