import Image from "next/image";
import Link from "next/link";
import type { CircuitRoute } from "@/data/routes";
import type { Locale } from "@/i18n/locales";
import { messages } from "@/i18n/messages";

type RouteCardProps = {
  locale: Locale;
  route: CircuitRoute;
};

export function RouteCard({ locale, route }: RouteCardProps) {
  const content = messages[locale];

  return (
    <article className="route-card">
      <Link
        aria-label={`${content.routeCardLink} : ${route.title}`}
        className="route-card-link"
        href={`/${locale}/circuits/${route.slug}`}
      >
        <div className="route-image-frame">
          <Image
            alt={route.imageAlt}
            className="route-image"
            fill
            sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw"
            src={route.image}
          />
        </div>
        <div className="route-card-content">
          <p className="route-number">{route.number}</p>
          <h3>{route.title}</h3>
          <p className="route-description">{route.summary}</p>
          <span className="route-card-link-label">
            {content.routeCardLink}
            <span aria-hidden="true">↗</span>
          </span>
        </div>
      </Link>
    </article>
  );
}
