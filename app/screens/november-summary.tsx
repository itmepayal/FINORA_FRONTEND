import { NovemberSummaryScreen } from "../../src/features/ai";
import { PremiumRouteGuard } from "../../src/features/premium/PremiumRouteGuard";

export default function MonthlySummaryRoute() {
  return <PremiumRouteGuard featureId="monthly-summary"><NovemberSummaryScreen /></PremiumRouteGuard>;
}
