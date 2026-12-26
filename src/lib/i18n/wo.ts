import type { OnboardingCopy } from "./fr";

export const wo: OnboardingCopy = {
  slides: [
    {
      image: "/onboarding/illustration-1-garde.png",
      alt: "Kurucu pharmasie bi ñuul, ak mbindub « De garde, 24h sur 24 »",
      titre: ["Pharmasie bi de garde,", "ñu gis ko léegi"],
      texte: ["Gisal pharmasie bi ubbikoon, bëccëg ak guddi."],
      bouton: "Suivant",
    },
    {
      image: "/onboarding/illustration-2-carte.png",
      alt: "Kártab dëkk bi ak pharmasie yi, yoon wi ak fiche pharmasie bi ubbikoon 350 meetar",
      titre: ["Lépp ci kártab bi"],
      texte: ["Pharmasie yi, centre yi ak lopitaal bi, ak yoonub dem."],
      bouton: "Suivant",
    },
    {
      image: "/onboarding/illustration-3-urgences.png",
      alt: "Ñatti kaartu ñaataale : SAMU 1515, pompiers 18, police 17, ak « Marche hors connexion »",
      titre: ["Ñaataale yi ci benn touch"],
      texte: ["Woo SAMU, pompiers walla police, même su amul internet."],
      bouton: "Tàmbali",
    },
  ],
  skip: "Weesu",
  slideLabel: (current, total, title) => `Kàrt ${current} ci ${total} : ${title}`,
};
