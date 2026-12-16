import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const ONBOARDING_KEY = "finora.onboarding.complete.v1";

type OnboardingListener = () => void;
const listeners = new Set<OnboardingListener>();

function notifyOnboardingListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore listener errors.
    }
  });
}

export function subscribeOnboardingChange(listener: OnboardingListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function getOnboardingComplete(): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      return globalThis.localStorage?.getItem(ONBOARDING_KEY) === "true";
    }
    return (await SecureStore.getItemAsync(ONBOARDING_KEY)) === "true";
  } catch {
    return false;
  }
}

export async function setOnboardingComplete(): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(ONBOARDING_KEY, "true");
    notifyOnboardingListeners();
    return;
  }
  await SecureStore.setItemAsync(ONBOARDING_KEY, "true");
  notifyOnboardingListeners();
}

export async function resetOnboardingComplete(): Promise<void> {
  try {
    if (Platform.OS === "web") {
      globalThis.localStorage?.removeItem(ONBOARDING_KEY);
    } else {
      await SecureStore.deleteItemAsync(ONBOARDING_KEY);
    }
  } finally {
    notifyOnboardingListeners();
  }
}
