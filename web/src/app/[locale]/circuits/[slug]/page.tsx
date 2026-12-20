import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RouteCard } from "@/components/route-card";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  findRoute,
  isRouteSlug,
  routeSlugs,
  routes,
} from "@/data/routes";
import { isLocale } from "@/i18n/locales";
import { messages } from "@/i18n/messages";

type RoutePageParams = {
  locale: string;
  slug: string;
};

export function generateStaticParams() {
  return routeSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RoutePageParams>;
}): Promise<Metadata> {
  const { locale, slug } = await params;

  if (!isLocale(locale)) {
    return { title: "YumTrip" };
  }

  const route = findRoute(locale, slug);

  if (!route) {
    return { title: "YumTrip" };
  }

  return {
    title: `${route.title} · YumTrip`,
    description: route.summary,
  };
}

export default async function RouteDetailsPage({
  params,
}: {
  params: Promise<RoutePageParams>;
}) {
  const { locale, slug } = await params;

  if (!isLocale(locale) || !isRouteSlug(slug)) {
    notFound();
  }

  const route = findRoute(locale, slug);

  if (!route) {
    notFound();
  }

  const content = messages[locale];
  const relatedRoutes = routes[locale].filter(
    (relatedRoute) => relatedRoute.slug !== route.slug,
  );

  return (
    <>
      <SiteHeader locale={locale} routeSlug={route.slug} />

      <main className="route-detail-page">
        <div className="route-page-width">
          <nav
            aria-label={content.routeBreadcrumbLabel}
            className="route-breadcrumbs"
          >
            <Link href={`/${locale}`}>{content.home}</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/${locale}#circuits`}>{content.routes}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{route.title}</span>
          </nav>

          <section
            aria-labelledby="route-title"
            className="route-detail-hero"
          >
            <div className="route-detail-hero-copy">
              <p className="route-detail-number">{route.number}</p>
              <p className="eyebrow">{content.routeHeroEyebrow}</p>
              <h1 id="route-title">{route.title}</h1>
              <p className="route-detail-summary">{route.summary}</p>
              <a className="button button-primary" href="#etapes">
                {content.routeStepsHeading}
                <span aria-hidden="true">↘</span>
              </a>
            </div>
            <div className="route-detail-visual">
              <Image
                alt={route.imageAlt}
                className="route-detail-image"
                fill
                priority
                sizes="(max-width: 900px) 100vw, 52vw"
                src={route.image}
              />
            </div>
          </section>

          <div className="route-detail-content">
            <section
              aria-labelledby="route-overview-title"
              className="route-overview"
            >
              <p className="eyebrow">{content.routeHeroEyebrow}</p>
              <h2 id="route-overview-title">{content.routeOverviewHeading}</h2>
              <p>{route.introduction}</p>
            </section>

            <section
              aria-labelledby="route-steps-title"
              className="route-steps-section"
              id="etapes"
            >
              <h2 id="route-steps-title">{content.routeStepsHeading}</h2>
              <ol className="route-steps-list">
                {route.steps.map((step, index) => (
                  <li className="route-step" key={`${route.slug}-${step.name}`}>
                    <span aria-hidden="true" className="route-step-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3>{step.name}</h3>
                  </li>
                ))}
              </ol>
            </section>

            <aside className="route-detail-aside">
              {route.practicalNotes && (
                <section
                  aria-labelledby="route-practical-title"
                  className="route-info-card"
                >
                  <p className="eyebrow">{content.routePracticalHeading}</p>
                  <h2 id="route-practical-title">
                    {content.routePracticalHeading}
                  </h2>
                  <ul>
                    {route.practicalNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </section>
              )}

              {route.optionalFoodStop && (
                <section
                  aria-labelledby="route-food-title"
                  className="route-info-card route-food-card"
                >
                  <p className="eyebrow">{content.optionalFoodHeading}</p>
                  <h2 id="route-food-title">{route.optionalFoodStop.name}</h2>
                  <p className="route-food-location">
                    {route.optionalFoodStop.location}
                  </p>
                  <p>{route.optionalFoodStop.description}</p>
                  <ul className="route-source-links">
                    {route.optionalFoodStop.links.map((link) => (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          {link.label}
                          <span aria-hidden="true"> ↗</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </aside>
          </div>

          <section
            aria-labelledby="related-routes-title"
            className="related-routes-section"
          >
            <div className="section-heading">
              <div>
                <p className="eyebrow">{content.routesEyebrow}</p>
                <h2 id="related-routes-title">{content.otherRoutesHeading}</h2>
              </div>
              <Link className="related-routes-back" href={`/${locale}#circuits`}>
                {content.routeBackLink}
                <span aria-hidden="true"> ↗</span>
              </Link>
            </div>
            <div className="route-grid">
              {relatedRoutes.map((relatedRoute) => (
                <RouteCard
                  key={relatedRoute.slug}
                  locale={locale}
                  route={relatedRoute}
                />
              ))}
            </div>
          </section>
        </div>
      </main>

      <SiteFooter locale={locale} routeSlug={route.slug} />
    </>
  );
}
