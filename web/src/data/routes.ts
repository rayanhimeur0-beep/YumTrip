import type { Locale } from "@/i18n/locales";

export const routeSlugs = [
  "vieux-nice",
  "quartier-du-port",
  "centre-ville",
  "riquier",
  "cimiez",
] as const;

export type RouteSlug = (typeof routeSlugs)[number];

export type RouteStep = {
  name: string;
};

export type RouteLink = {
  label: string;
  href: string;
};

export type OptionalFoodStop = {
  name: string;
  location: string;
  description: string;
  links: RouteLink[];
};

export type CircuitRoute = {
  slug: RouteSlug;
  number: string;
  image: string;
  imageAlt: string;
  title: string;
  summary: string;
  introduction: string;
  steps: RouteStep[];
  practicalNotes?: string[];
  optionalFoodStop?: OptionalFoodStop;
};

export function isRouteSlug(value: string): value is RouteSlug {
  return routeSlugs.some((slug) => slug === value);
}

export function findRoute(
  locale: Locale,
  slug: string,
): CircuitRoute | undefined {
  return routes[locale].find((route) => route.slug === slug);
}

export const routes: Record<Locale, CircuitRoute[]> = {
  fr: [
    {
      slug: "vieux-nice",
      number: "01 / VIEUX-NICE",
      image: "/images/routes/vieux-nice.png",
      imageAlt: "Illustration cartographique du circuit du Vieux-Nice",
      title: "Vieux-Nice",
      summary:
        "Ruelles, façades et points de vue autour de la colline du Château.",
      introduction:
        "L’illustration propose sept repères, de la ruine du Château à la place Rossetti, en passant par les rues du Vieux-Nice.",
      steps: [
        { name: "Ruine du Château" },
        { name: "Cascade du Château" },
        { name: "Promenade des Anglais" },
        { name: "Cours Saleya" },
        { name: "Petites rues du Vieux-Nice" },
        { name: "Cathédrale Sainte-Réparate" },
        { name: "Place Rossetti" },
      ],
      practicalNotes: [
        "L’ancienne fiche « Des ruelles au port » signalait des pavés et des ruelles étroites, et précisait que l’accessibilité intégrale n’était pas garantie.",
        "Cette fiche recommandait de vérifier le calendrier du marché du Cours Saleya avant la visite.",
      ],
    },
    {
      slug: "quartier-du-port",
      number: "02 / QUARTIER DU PORT",
      image: "/images/routes/quartier-du-port.png",
      imageAlt: "Illustration cartographique du circuit du quartier du Port",
      title: "Quartier du Port",
      summary:
        "Un parcours entre le bassin du port, les places et les repères du quartier.",
      introduction:
        "L’illustration numérote quatre repères, de la place Garibaldi au phare, en passant par l’église Notre-Dame et le Monument aux Morts.",
      steps: [
        { name: "Place Garibaldi" },
        { name: "Église Notre-Dame" },
        { name: "Monument aux Morts" },
        { name: "Phare" },
      ],
      optionalFoodStop: {
        name: "Chez Pipo",
        location: "13 rue Bavastro",
        description:
          "Cette adresse figurait comme arrêt facultatif dans l’ancienne fiche « Des ruelles au port » ; elle n’est ni incluse ni garantie sur ce circuit. Spécialités dont la socca. Achat individuel ; horaires, prix et disponibilités à vérifier. Aucun repas ni partenariat n’est inclus.",
        links: [
          {
            label: "Carte de Chez Pipo",
            href: "https://www.chezpipo.fr/fr/la-carte",
          },
          {
            label: "Contact de Chez Pipo",
            href: "https://www.chezpipo.fr/fr/contact",
          },
        ],
      },
    },
    {
      slug: "centre-ville",
      number: "03 / CENTRE-VILLE",
      image: "/images/routes/centre-ville.png",
      imageAlt: "Illustration cartographique du circuit du centre-ville",
      title: "Centre-ville",
      summary:
        "Culture, commerces et espaces verts autour des grandes avenues niçoises.",
      introduction:
        "L’illustration relie quatre repères du centre-ville, de la basilique Notre-Dame au début de la Coulée verte.",
      steps: [
        { name: "Basilique Notre-Dame" },
        { name: "Avenue Jean-Médecin" },
        { name: "Place Masséna et Fontaine du Soleil" },
        { name: "Début de la Coulée verte" },
      ],
      optionalFoodStop: {
        name: "Maison Auer",
        location: "7 rue Saint-François-de-Paule",
        description:
          "Une ancienne fiche du parcours « Nice, ville de villégiature d’hiver » mentionnait Maison Auer comme détour facultatif, et non comme étape. Confiseries à acheter individuellement ; horaires, stock et prix à vérifier. Aucun partenariat n’est annoncé.",
        links: [{ label: "Site de Maison Auer", href: "https://www.maison-auer.com/" }],
      },
    },
    {
      slug: "riquier",
      number: "04 / RIQUIER",
      image: "/images/routes/riquier.png",
      imageAlt: "Illustration cartographique du circuit de Riquier",
      title: "Riquier",
      summary:
        "Lieux culturels, places de quartier et espaces verts à découvrir à pied.",
      introduction:
        "L’illustration numérote cinq repères du quartier, de la Tête Carrée au prolongement de la Coulée verte.",
      steps: [
        { name: "La Tête Carrée" },
        { name: "Bibliothèque Louis-Nucéra" },
        { name: "Place de la République" },
        { name: "Église Saint-Joseph" },
        { name: "Prolongement de la Coulée verte" },
      ],
    },
    {
      slug: "cimiez",
      number: "05 / CIMIEZ",
      image: "/images/routes/cimiez.png",
      imageAlt: "Illustration cartographique du circuit de Cimiez",
      title: "Cimiez",
      summary: "Jardins, patrimoine et panoramas dans les hauteurs de Nice.",
      introduction:
        "L’illustration numérote quatre repères, du Jardin des Arènes au point de vue panoramique sur Nice.",
      steps: [
        { name: "Jardin des Arènes" },
        { name: "Musée Matisse" },
        { name: "Monastère de Cimiez" },
        { name: "Vue panoramique sur Nice" },
      ],
    },
  ],
  en: [
    {
      slug: "vieux-nice",
      number: "01 / OLD NICE",
      image: "/images/routes/vieux-nice.png",
      imageAlt: "Illustrated map of the Old Nice route",
      title: "Old Nice",
      summary: "Lanes, façades and viewpoints around Castle Hill.",
      introduction:
        "The illustration shows seven landmarks, from the Castle ruins to Place Rossetti, via the lanes of Old Nice.",
      steps: [
        { name: "Castle ruins" },
        { name: "Castle Waterfall" },
        { name: "Promenade des Anglais" },
        { name: "Cours Saleya" },
        { name: "Lanes of Old Nice" },
        { name: "Sainte-Réparate Cathedral" },
        { name: "Place Rossetti" },
      ],
      practicalNotes: [
        "The older “Old Town to the Harbour” route noted cobbles and narrow lanes, and stated that full accessibility was not guaranteed.",
        "That route also advised checking the Cours Saleya market calendar before visiting.",
      ],
    },
    {
      slug: "quartier-du-port",
      number: "02 / HARBOUR DISTRICT",
      image: "/images/routes/quartier-du-port.png",
      imageAlt: "Illustrated map of the Harbour district route",
      title: "Harbour District",
      summary:
        "A route among the harbour basin, squares and neighbourhood landmarks.",
      introduction:
        "The illustration numbers four landmarks, from Place Garibaldi to the lighthouse, via Notre-Dame Church and the Monument aux Morts.",
      steps: [
        { name: "Place Garibaldi" },
        { name: "Notre-Dame Church" },
        { name: "Monument aux Morts" },
        { name: "Lighthouse" },
      ],
      optionalFoodStop: {
        name: "Chez Pipo",
        location: "13 rue Bavastro",
        description:
          "This address appeared as an optional food stop in the older “Old Town to the Harbour” route; it is not included or guaranteed on this circuit. Specialities include socca. Individual purchase; check opening hours, prices and availability. No meal or partnership is included.",
        links: [
          {
            label: "Chez Pipo menu",
            href: "https://www.chezpipo.fr/fr/la-carte",
          },
          {
            label: "Chez Pipo contact",
            href: "https://www.chezpipo.fr/fr/contact",
          },
        ],
      },
    },
    {
      slug: "centre-ville",
      number: "03 / CITY CENTRE",
      image: "/images/routes/centre-ville.png",
      imageAlt: "Illustrated map of the city centre route",
      title: "City Centre",
      summary:
        "Culture, shopping and green spaces around Nice’s main avenues.",
      introduction:
        "The illustration links four city-centre landmarks, from Notre-Dame Basilica to the start of the Coulée verte.",
      steps: [
        { name: "Notre-Dame Basilica" },
        { name: "Avenue Jean-Médecin" },
        { name: "Place Masséna and Fontaine du Soleil" },
        { name: "Start of the Coulée verte" },
      ],
      optionalFoodStop: {
        name: "Maison Auer",
        location: "7 rue Saint-François-de-Paule",
        description:
          "An older “Winter Resort Nice” route mentioned Maison Auer as an optional detour, not a route stop. Confectionery is for individual purchase; check opening hours, stock and prices. No partnership is represented.",
        links: [{ label: "Maison Auer website", href: "https://www.maison-auer.com/" }],
      },
    },
    {
      slug: "riquier",
      number: "04 / RIQUIER",
      image: "/images/routes/riquier.png",
      imageAlt: "Illustrated map of the Riquier route",
      title: "Riquier",
      summary:
        "Cultural landmarks, neighbourhood squares and green spaces to explore on foot.",
      introduction:
        "The illustration numbers five landmarks, from La Tête Carrée to the extension of the Coulée verte.",
      steps: [
        { name: "La Tête Carrée" },
        { name: "Louis-Nucéra Library" },
        { name: "Place de la République" },
        { name: "Saint-Joseph Church" },
        { name: "Extension of the Coulée verte" },
      ],
    },
    {
      slug: "cimiez",
      number: "05 / CIMIEZ",
      image: "/images/routes/cimiez.png",
      imageAlt: "Illustrated map of the Cimiez route",
      title: "Cimiez",
      summary: "Gardens, heritage and panoramic views in the hills above Nice.",
      introduction:
        "The illustration numbers four landmarks, from Jardin des Arènes to a panoramic viewpoint over Nice.",
      steps: [
        { name: "Jardin des Arènes" },
        { name: "Musée Matisse" },
        { name: "Monastère de Cimiez" },
        { name: "Panoramic viewpoint over Nice" },
      ],
    },
  ],
};
