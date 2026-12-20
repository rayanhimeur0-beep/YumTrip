import Image from "next/image";
import { notFound } from "next/navigation";
import { routes } from "@/data/routes";
import { RouteCard } from "@/components/route-card";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isLocale } from "@/i18n/locales";
import { messages } from "@/i18n/messages";

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  const content = messages[locale];

  return (
    <>
      <SiteHeader isHome locale={locale} />

      <main>
        <section aria-labelledby="hero-title" className="hero">
          <Image
            alt=""
            className="hero-image"
            fill
            priority
            sizes="100vw"
            src="/images/nice-panorama.webp"
          />
          <div className="hero-shade" />
          <div className="hero-content page-width">
            <p className="hero-eyebrow">
              <span aria-hidden="true" className="eyebrow-dot" />
              {content.heroEyebrow}
            </p>
            <h1 id="hero-title">{content.heroTitle}</h1>
            <p className="hero-description">{content.heroDescription}</p>
            <a className="button button-primary" href="#circuits">
              {content.heroCta}
              <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div aria-hidden="true" className="hero-caption">
            <span>{content.heroCity}</span>
            <span className="caption-divider" />
            <span>{content.heroRegion}</span>
          </div>
          <a className="hero-scroll" href="#circuits">
            <span aria-hidden="true" className="scroll-line" />
            {content.scrollLabel}
          </a>
        </section>

        <section
          aria-labelledby="routes-title"
          className="section routes-section page-width"
          id="circuits"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">{content.routesEyebrow}</p>
              <h2 id="routes-title">{content.routesTitle}</h2>
            </div>
            <p className="section-intro">{content.routesDescription}</p>
          </div>

          <div className="route-grid">
            {routes[locale].map((route) => (
              <RouteCard key={route.slug} locale={locale} route={route} />
            ))}
          </div>
        </section>

        <section
          aria-labelledby="experience-title"
          className="experience-section"
          id="experience"
        >
          <div className="page-width">
            <div className="section-heading experience-heading">
              <div>
                <p className="eyebrow">{content.experienceEyebrow}</p>
                <h2 id="experience-title">{content.experienceTitle}</h2>
              </div>
              <p className="section-intro">{content.experienceDescription}</p>
            </div>
            <div className="experience-grid">
              {content.experienceItems.map((item, index) => (
                <article className="experience-card" key={item.title}>
                  <span aria-hidden="true" className="experience-number">
                    0{index + 1}
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="account-title"
          className="account-section page-width"
          id="espace-personnel"
        >
          <div className="account-heading">
            <p className="eyebrow">{content.accountEyebrow}</p>
            <h2 id="account-title">{content.accountTitle}</h2>
            <p>{content.accountDescription}</p>
          </div>
          <div className="account-options">
            <article className="account-option" id="connexion">
              <span aria-hidden="true" className="account-symbol">
                01
              </span>
              <h3>{content.login}</h3>
              <p>{content.loginUnavailable}</p>
            </article>
            <article className="account-option" id="profil">
              <span aria-hidden="true" className="account-symbol">
                02
              </span>
              <h3>{content.profile}</h3>
              <p>{content.profileUnavailable}</p>
            </article>
          </div>
        </section>
      </main>

      <SiteFooter locale={locale} />
    </>
  );
}
