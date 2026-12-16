import { router } from "expo-router";
import {
  hasVerifiedPremiumAccess,
  loadSubscriptionSnapshot,
} from "./billingService";
import { usePremiumAccess } from "./usePremiumAccess";

/** Shared entry point for every feature tile in the Fino AI hub. */
export function usePremiumFeatureNavigation() {
  const access = usePremiumAccess();

  const navigateToFeature = async (feature: {
    id: string;
    route: string;
    requiresPremium: boolean;
  }) => {
    if (!feature.requiresPremium) {
      router.push(feature.route as never);
      return;
    }

    let hasPremiumAccess = access.hasPremiumAccess;
    if (!hasPremiumAccess && access.loading) {
      try {
        hasPremiumAccess = hasVerifiedPremiumAccess(
          await loadSubscriptionSnapshot(),
        );
      } catch {
        hasPremiumAccess = false;
      }
    }

    if (hasPremiumAccess) {
      router.push(feature.route as never);
      return;
    }

    router.push({
      pathname: "/screens/premium",
      params: { lockedFeature: feature.id },
    } as never);
  };

  return { access, navigateToFeature };
}
