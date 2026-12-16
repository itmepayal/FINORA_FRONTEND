export type SubscriptionStatus =
  | "checking"
  | "unavailable"
  | "free"
  | "pending"
  | "active"
  | "expired";

export type SubscriptionPlan = {
  productId: string;
  title: string;
  localizedPrice: string;
  billingPeriod: string;
  renewalDisclosure?: string;
};

/**
 * `active` snapshots must come from trusted purchase verification. In a
 * configured release this is where the billing provider/backend adapter is
 * connected. It must not be replaced by a locally persisted Premium flag.
 */
export type SubscriptionSnapshot = {
  status: SubscriptionStatus;
  verified: boolean;
  expiresAt?: string;
  willRenew?: boolean;
  productId?: string;
  plans: readonly SubscriptionPlan[];
};

export class BillingUnavailableError extends Error {
  constructor() {
    super("Subscription billing is not configured for this app build.");
    this.name = "BillingUnavailableError";
  }
}

/** No billing provider, product configuration, or receipt verifier exists yet. */
export async function loadSubscriptionSnapshot(): Promise<SubscriptionSnapshot> {
  return { status: "unavailable", verified: false, plans: [] };
}

export async function purchaseSubscription(
  _productId: string,
): Promise<SubscriptionSnapshot> {
  throw new BillingUnavailableError();
}

export async function restoreSubscription(): Promise<SubscriptionSnapshot> {
  throw new BillingUnavailableError();
}

export async function manageSubscription(): Promise<never> {
  throw new BillingUnavailableError();
}

export function hasVerifiedPremiumAccess(
  snapshot: SubscriptionSnapshot,
  now = Date.now(),
) {
  if (snapshot.status !== "active" || !snapshot.verified || !snapshot.expiresAt)
    return false;
  const expiresAt = Date.parse(snapshot.expiresAt);
  return Number.isFinite(expiresAt) && expiresAt > now;
}
