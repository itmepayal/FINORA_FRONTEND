import { CashFlowForecastScreen } from "../../src/features/ai";
import { PremiumRouteGuard } from "../../src/features/premium/PremiumRouteGuard";

export default function CashFlowForecastRoute() {
  return <PremiumRouteGuard featureId="cash-flow-forecast"><CashFlowForecastScreen /></PremiumRouteGuard>;
}
