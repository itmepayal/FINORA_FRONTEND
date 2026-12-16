import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  loadSubscriptionSnapshot,
  hasVerifiedPremiumAccess,
  type SubscriptionSnapshot,
} from "./billingService";

const UNAVAILABLE_SNAPSHOT: SubscriptionSnapshot = {
  status: "unavailable",
  verified: false,
  plans: [],
};

export function usePremiumAccess() {
  const [snapshot, setSnapshot] = useState(UNAVAILABLE_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useFocusEffect(
    useCallback(() => {
    let mounted = true;
    loadSubscriptionSnapshot()
      .then((result) => {
        if (mounted) {
          setSnapshot(result);
          setError(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setSnapshot(UNAVAILABLE_SNAPSHOT);
          setError(true);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
    }, []),
  );

  return {
    ...snapshot,
    loading,
    error,
    hasPremiumAccess: hasVerifiedPremiumAccess(snapshot),
  };
}
