export type OnboardingCopy = {
  slides: {
    image: string;
    alt: string;
    titre: string[];
    texte: string[];
    bouton: string;
  }[];
  skip: string;
  slideLabel: (current: number, total: number, title: string) => string;
};

export const fr: OnboardingCopy = {
  slides: [
    {
      image: "/onboarding/illustration-1-garde.png",
      alt: "Croix de pharmacie verte avec une épingle de carte et la mention De garde, 24h sur 24",
      titre: ["La pharmacie de garde,", "tout de suite"],
      texte: ["Trouve la pharmacie ouverte, de jour comme de nuit."],
      bouton: "Suivant",
    },
    {
      image: "/onboarding/illustration-2-carte.png",
      alt: "Carte de la ville avec des épingles de pharmacies, un trajet en pointillés et une fiche de pharmacie ouverte à 350 mètres",
      titre: ["Tout est sur la carte"],
      texte: ["Pharmacies, centres de santé et hôpital, avec l'itinéraire."],
      bouton: "Suivant",
    },
    {
      image: "/onboarding/illustration-3-urgences.png",
      alt: "Trois cartes d'urgence : SAMU 1515, pompiers 18 et police 17, et la mention Marche hors connexion",
      titre: ["Les urgences en un geste"],
      texte: ["Appelle le SAMU, les pompiers ou la police, même sans internet."],
      bouton: "Commencer",
    },
  ],
  skip: "Passer",
  slideLabel: (current, total, title) => `Écran ${current} sur ${total} : ${title}`,
};
