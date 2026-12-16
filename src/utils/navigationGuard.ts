import type { AuthSessionState } from "../features/auth/services/authSession.service";

export type InitialAppRoute = "/onboarding/welcome" | "/auth/login" | "/(tabs)";

export function resolveInitialRoute({
  onboardingComplete,
  session,
}: {
  onboardingComplete: boolean;
  session: AuthSessionState;
}): InitialAppRoute {
  if (session.status === "authenticated") {
    return "/(tabs)";
  }
  if (onboardingComplete) {
    return "/auth/login";
  }
  return "/onboarding/welcome";
}

const PROTECTED_SEGMENTS = new Set(["(tabs)", "screens", "add-transaction"]);

export function resolveGuardRedirect({
  segments,
  onboardingComplete,
  authenticated,
  galleryPreview = false,
}: {
  segments: readonly string[];
  onboardingComplete: boolean;
  authenticated: boolean;
  galleryPreview?: boolean;
}): InitialAppRoute | null {
  if (galleryPreview) {
    return null;
  }

  const topSegment = segments[0];

  // Let FinoraSplashScreen on "/" finish its entrance and perform initial routing.
  if (!topSegment) {
    return null;
  }

  if (authenticated) {
    if (topSegment === "onboarding" || topSegment === "auth") {
      return "/(tabs)";
    }
    return null;
  }

  if (PROTECTED_SEGMENTS.has(topSegment)) {
    return onboardingComplete ? "/auth/login" : "/onboarding/welcome";
  }

  return null;
}
