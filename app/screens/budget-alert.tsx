import { BudgetAlertScreen } from "../../src/features/ai";
import { PremiumRouteGuard } from "../../src/features/premium/PremiumRouteGuard";

export default function BudgetAlertRoute() {
  return <PremiumRouteGuard featureId="budget-alert"><BudgetAlertScreen /></PremiumRouteGuard>;
}
