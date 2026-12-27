import { fr, type OnboardingCopy } from "./i18n/fr";
import { wo } from "./i18n/wo";

export type { OnboardingCopy } from "./i18n/fr";

export function getOnboardingCopy(lang?: string): OnboardingCopy {
  const candidate = (lang ?? (typeof navigator !== "undefined" ? navigator.language : "fr")).toLowerCase();
  return candidate.startsWith("wo") ? wo : fr;
}

export const ONBOARDING_KEY = "pharmap:onboarding:v1";

