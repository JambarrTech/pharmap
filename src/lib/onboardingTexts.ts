export type OnboardingCard = {
  label: string;
  value: string;
};

export type OnboardingSlideContent = {
  title: string;
  description: string;
  indicator?: string;
  cards?: OnboardingCard[];
};

export type OnboardingSlide = {
  src: string;
  alt: string;
  next: boolean;
  skip: boolean;
  content?: OnboardingSlideContent;
};

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    src: "/screens/ecran-1.png",
    alt: "La pharmacie de garde, tout de suite. Trouve la pharmacie ouverte, de jour comme de nuit.",
    next: true,
    skip: true,
  },
  {
    src: "/screens/ecran-2.png",
    alt: "Tout est sur la carte. Pharmacies, centres de santé et hôpitaux, avec l'itinéraire.",
    next: true,
    skip: true,
    content: {
      title: "Tout est sur la carte",
      description: "Pharmacies, centres de santé et hôpitaux, avec l'itinéraire.",
      indicator: "Passer",
      cards: [{ label: "Pharmacie du Centre", value: "Ouvert · 350 m" }],
    },
  },
  {
    src: "/screens/ecran-3.png",
    alt: "Les urgences en un geste. Appelle le SAMU, les pompiers ou la police, même sans internet.",
    next: false,
    skip: false,
    content: {
      title: "Les urgences en un geste",
      description: "Appelle le SAMU, les pompiers ou la police, même sans internet.",
      indicator: "Marche hors connexion",
      cards: [
        { label: "SAMU", value: "Appel gratuit — 1515" },
        { label: "Pompiers", value: "Appel gratuit — 18" },
        { label: "Police", value: "Appel gratuit — 17" },
      ],
    },
  },
];
