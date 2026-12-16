import { useSyncExternalStore } from "react";
import { AccessibilityInfo, type EmitterSubscription } from "react-native";

let reducedMotion = true;
let nativeSubscription: EmitterSubscription | undefined;
const listeners = new Set<() => void>();

function updatePreference(enabled: boolean) {
  if (reducedMotion === enabled) return;
  reducedMotion = enabled;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    nativeSubscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      updatePreference,
    );
    void AccessibilityInfo.isReduceMotionEnabled()
      .then(updatePreference)
      .catch(() => undefined);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      nativeSubscription?.remove();
      nativeSubscription = undefined;
    }
  };
}

function getSnapshot() {
  return reducedMotion;
}

/** Shares one native accessibility subscription across every animated component. */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
