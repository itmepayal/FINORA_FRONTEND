import { SmartBudgetScreen } from "../../src/features/ai";
import { PremiumRouteGuard } from "../../src/features/premium/PremiumRouteGuard";

export default function SmartBudgetRoute() {
  return (
    <PremiumRouteGuard featureId="smart-budget">
      <SmartBudgetScreen />
    </PremiumRouteGuard>
  );
}
