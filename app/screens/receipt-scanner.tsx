import { ReceiptScannerScreen } from "../../src/features/receipts";
import { PremiumRouteGuard } from "../../src/features/premium/PremiumRouteGuard";

export default function ReceiptScannerRoute() {
  return <PremiumRouteGuard featureId="receipt-capture"><ReceiptScannerScreen /></PremiumRouteGuard>;
}
