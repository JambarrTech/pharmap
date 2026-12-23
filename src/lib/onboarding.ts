import { fr } from "./i18n/fr";

export type OnboardingSlide = {
  image: string;
  alt: string;
  titre: string[];
  texte: string[];
  bouton: string;
};

export const ONBOARDING_KEY = "pharmap:onboarding:v1";
export const ONBOARDING_SLIDES: OnboardingSlide[] = fr.slides;
export const ONBOARDING_SKIP = fr.skip;
export const onboardingSlideLabel = fr.slideLabel;
