import { UnusualSpendingScreen } from "../../src/features/ai";
import { PremiumRouteGuard } from "../../src/features/premium/PremiumRouteGuard";

export default function UnusualSpendingRoute() {
  return <PremiumRouteGuard featureId="unusual-spending"><UnusualSpendingScreen /></PremiumRouteGuard>;
}
