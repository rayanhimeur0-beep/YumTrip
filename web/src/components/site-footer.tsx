import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import { messages } from "@/i18n/messages";
import type { RouteSlug } from "@/data/routes";

type SiteFooterProps = {
  locale: Locale;
  routeSlug?: RouteSlug;
};

export function SiteFooter({ locale, routeSlug }: SiteFooterProps) {
  const content = messages[locale];
  const otherLocale = locale === "fr" ? "en" : "fr";
  const otherLocaleHref = routeSlug
    ? `/${otherLocale}/circuits/${routeSlug}`
    : `/${otherLocale}`;

  return (
    <footer className="site-footer">
      <div className="page-width footer-content">
        <Link aria-label={content.brandAlt} className="footer-brand" href={`/${locale}`}>
          YumTrip<span>.</span>
        </Link>
        <p>{content.footerText}</p>
        <Link
          className="footer-language"
          href={otherLocaleHref}
          lang={otherLocale}
        >
          {content.languageLabel}
        </Link>
      </div>
    </footer>
  );
}
