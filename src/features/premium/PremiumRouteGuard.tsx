import type { ReactNode } from "react";
import { Redirect } from "expo-router";
import type { PremiumFeatureId } from "./catalog";
import { usePremiumAccess } from "./usePremiumAccess";

export function PremiumRouteGuard({
  featureId,
  children,
}: {
  featureId: PremiumFeatureId;
  children: ReactNode;
}) {
  const access = usePremiumAccess();
  if (access.loading) return null;
  if (access.hasPremiumAccess) return children;

  return (
    <Redirect
      href={{
        pathname: "/screens/premium",
        params: { lockedFeature: featureId },
      } as never}
    />
  );
}
