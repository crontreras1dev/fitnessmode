import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/lib/seo/site";

const linkClass =
  "text-text-muted hover:text-text hover:underline underline-offset-4 text-sm";

export function SiteFooter() {
  const t = useTranslations("footer");

  const groups = [
    {
      title: t("explore"),
      links: [
        { href: "/search", label: t("findTrainer") },
        { href: "/favorites", label: t("favorites") },
      ],
    },
    {
      title: t("trainers"),
      links: [
        { href: "/for-trainers", label: t("forTrainers") },
        { href: "/signup", label: t("signUp") },
      ],
    },
    {
      title: t("legal"),
      links: [
        { href: "/privacy", label: t("privacy") },
        { href: "/terms", label: t("terms") },
        { href: "/cookies", label: t("cookies") },
      ],
    },
  ];

  return (
    <footer className="border-border mt-auto border-t">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-3">
          {groups.map((group) => (
            <div key={group.title}>
              <h3 className="text-text text-sm font-semibold">{group.title}</h3>
              <ul className="mt-4 flex flex-col gap-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-border mt-12 border-t pt-8">
          <p className="text-text-muted text-sm">
            {t("tagline", { year: new Date().getFullYear(), site: siteConfig.name })}
          </p>
        </div>
      </div>
    </footer>
  );
}
