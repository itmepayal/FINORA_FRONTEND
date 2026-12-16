import { GoalPlannerScreen } from "../../src/features/ai";
import { PremiumRouteGuard } from "../../src/features/premium/PremiumRouteGuard";

export default function GoalPlannerRoute() {
  return <PremiumRouteGuard featureId="goal-planner"><GoalPlannerScreen /></PremiumRouteGuard>;
}
