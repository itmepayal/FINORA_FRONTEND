import { FinanceAssistantScreen } from "../../src/features/ai-assistant";
import { PremiumRouteGuard } from "../../src/features/premium/PremiumRouteGuard";

export default function FinanceAssistantRoute() {
  return <PremiumRouteGuard featureId="finance-assistant"><FinanceAssistantScreen /></PremiumRouteGuard>;
}
