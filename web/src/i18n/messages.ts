import type { Locale } from "./locales";

export const messages = {
  fr: {
    metadataTitle: "YumTrip — Découvrir Nice autrement",
    metadataDescription:
      "Explorez cinq quartiers de Nice à travers leurs circuits illustrés.",
    navigationLabel: "Navigation principale",
    brandAlt: "YumTrip — Accueil",
    home: "Accueil",
    routes: "Circuits",
    login: "Connexion",
    profile: "Profil",
    languageLabel: "View in English",
    heroEyebrow: "Nice, côté Méditerranée",
    heroCity: "Nice",
    heroRegion: "Côte d’Azur",
    heroTitle: "Nice se découvre à pied.",
    heroDescription:
      "Cinq quartiers, cinq ambiances. Prenez le temps de découvrir la ville à votre rythme.",
    heroCta: "Explorer les circuits",
    scrollLabel: "Découvrir",
    routesEyebrow: "La ville en cinq escales",
    routesTitle: "Un autre regard sur Nice",
    routesDescription:
      "Des quartiers emblématiques et leurs itinéraires illustrés, pour préparer vos prochaines balades.",
    experienceEyebrow: "L’esprit YumTrip",
    experienceTitle: "La ville, à votre façon",
    experienceDescription:
      "Des idées de promenades pour prendre le temps d’observer, de flâner et de choisir votre chemin.",
    experienceItems: [
      {
        title: "Prenez votre temps",
        description:
          "Parcourez chaque quartier librement et faites vos propres découvertes.",
      },
      {
        title: "Suivez le fil des quartiers",
        description:
          "Les illustrations donnent un aperçu des lieux et repères à découvrir.",
      },
      {
        title: "Préparez votre visite",
        description:
          "Vérifiez sur place les horaires, accès et conditions, qui peuvent évoluer.",
      },
    ],
    accountEyebrow: "Votre espace",
    accountTitle: "On se retrouve bientôt.",
    accountDescription:
      "La connexion et les profils ne sont pas encore disponibles dans cette nouvelle application.",
    loginUnavailable:
      "Aucune connexion n’est proposée pour le moment. Cette page ne collecte pas d’identifiants.",
    profileUnavailable:
      "La création et la consultation d’un profil ne sont pas encore disponibles.",
    routeBreadcrumbLabel: "Fil d’Ariane",
    routeHeroEyebrow: "Circuit illustré",
    routeOverviewHeading: "Le parcours",
    routeStepsHeading: "Étapes du circuit",
    routePracticalHeading: "À savoir",
    optionalFoodHeading: "Arrêt gourmand facultatif",
    otherRoutesHeading: "Continuer la découverte",
    routeBackLink: "Retour aux circuits",
    routeCardLink: "Découvrir ce circuit",
    footerText: "Des balades niçoises, à votre rythme.",
  },
  en: {
    metadataTitle: "YumTrip — Discover Nice differently",
    metadataDescription:
      "Explore five districts of Nice through illustrated walking routes.",
    navigationLabel: "Main navigation",
    brandAlt: "YumTrip — Home",
    home: "Home",
    routes: "Routes",
    login: "Log in",
    profile: "Profile",
    languageLabel: "Voir en français",
    heroEyebrow: "Nice, by the Mediterranean",
    heroCity: "Nice",
    heroRegion: "French Riviera",
    heroTitle: "Discover Nice on foot.",
    heroDescription:
      "Five neighbourhoods, five different moods. Take your time and explore the city at your own pace.",
    heroCta: "Explore the routes",
    scrollLabel: "Discover",
    routesEyebrow: "The city in five stops",
    routesTitle: "See Nice from a new angle",
    routesDescription:
      "Iconic neighbourhoods and illustrated routes to inspire your next walk.",
    experienceEyebrow: "The YumTrip spirit",
    experienceTitle: "The city, your way",
    experienceDescription:
      "Ideas for walks that leave time to look around, wander and find your own way.",
    experienceItems: [
      {
        title: "Take your time",
        description:
          "Explore each neighbourhood at your own pace and make your own discoveries.",
      },
      {
        title: "Find your way around",
        description:
          "Illustrations offer a glimpse of the places and landmarks to discover.",
      },
      {
        title: "Plan your visit",
        description:
          "Check opening times, access and local conditions, as they may change.",
      },
    ],
    accountEyebrow: "Your space",
    accountTitle: "See you soon.",
    accountDescription:
      "Sign-in and profile features are not yet available in this new application.",
    loginUnavailable:
      "Sign-in is not available yet. This page does not collect credentials.",
    profileUnavailable:
      "Creating and viewing a profile is not available yet.",
    routeBreadcrumbLabel: "Breadcrumb",
    routeHeroEyebrow: "Illustrated route",
    routeOverviewHeading: "The route",
    routeStepsHeading: "Route stops",
    routePracticalHeading: "Good to know",
    optionalFoodHeading: "Optional food stop",
    otherRoutesHeading: "Keep exploring",
    routeBackLink: "Back to routes",
    routeCardLink: "Explore this route",
    footerText: "Nice walks, at your own pace.",
  },
} satisfies Record<
  Locale,
  {
    metadataTitle: string;
    metadataDescription: string;
    navigationLabel: string;
    brandAlt: string;
    home: string;
    routes: string;
    login: string;
    profile: string;
    languageLabel: string;
    heroEyebrow: string;
    heroCity: string;
    heroRegion: string;
    heroTitle: string;
    heroDescription: string;
    heroCta: string;
    scrollLabel: string;
    routesEyebrow: string;
    routesTitle: string;
    routesDescription: string;
    experienceEyebrow: string;
    experienceTitle: string;
    experienceDescription: string;
    experienceItems: { title: string; description: string }[];
    accountEyebrow: string;
    accountTitle: string;
    accountDescription: string;
    loginUnavailable: string;
    profileUnavailable: string;
    routeBreadcrumbLabel: string;
    routeHeroEyebrow: string;
    routeOverviewHeading: string;
    routeStepsHeading: string;
    routePracticalHeading: string;
    optionalFoodHeading: string;
    otherRoutesHeading: string;
    routeBackLink: string;
    routeCardLink: string;
    footerText: string;
  }
>;
