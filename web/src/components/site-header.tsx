import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import { messages } from "@/i18n/messages";
import type { RouteSlug } from "@/data/routes";

type SiteHeaderProps = {
  locale: Locale;
  isHome?: boolean;
  routeSlug?: RouteSlug;
};

export function SiteHeader({
  locale,
  isHome = false,
  routeSlug,
}: SiteHeaderProps) {
  const content = messages[locale];
  const otherLocale = locale === "fr" ? "en" : "fr";
  const homeHref = `/${locale}`;
  const routeHref = isHome ? "#circuits" : `${homeHref}#circuits`;
  const otherLocaleHref = routeSlug
    ? `/${otherLocale}/circuits/${routeSlug}`
    : `/${otherLocale}`;

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link aria-label={content.brandAlt} className="brand" href={homeHref}>
          <Image
            alt=""
            height={185}
            priority
            src="/images/yumtrip-logo.png"
            width={315}
          />
        </Link>

        <nav aria-label={content.navigationLabel} className="main-nav">
          <Link
            aria-current={isHome ? "page" : undefined}
            className="nav-link"
            href={homeHref}
          >
            {content.home}
          </Link>
          <Link className="nav-link" href={routeHref}>
            {content.routes}
          </Link>
          <Link className="nav-link" href={`${homeHref}#connexion`}>
            {content.login}
          </Link>
          <Link className="nav-link" href={`${homeHref}#profil`}>
            {content.profile}
          </Link>
          <Link
            aria-label={content.languageLabel}
            className="language-link"
            href={otherLocaleHref}
            lang={otherLocale}
          >
            {otherLocale.toUpperCase()}
          </Link>
        </nav>
      </div>
    </header>
  );
}
