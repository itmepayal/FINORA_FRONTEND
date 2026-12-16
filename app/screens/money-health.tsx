import { MoneyHealthScreen } from "../../src/features/ai";
import { PremiumRouteGuard } from "../../src/features/premium/PremiumRouteGuard";

export default function MoneyHealthRoute() {
  return <PremiumRouteGuard featureId="money-health"><MoneyHealthScreen /></PremiumRouteGuard>;
}
