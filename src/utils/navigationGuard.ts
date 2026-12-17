import type { AuthSessionState } from "../features/auth/services/authSession.service";
import type { AuthStatus } from "../store/auth/auth.store";

export type InitialAppRoute = "/onboarding/welcome" | "/auth/login" | "/(tabs)";

export function resolveInitialRoute({
  onboardingComplete,
  session,
  authStatus,
}: {
  onboardingComplete: boolean;
  session?: AuthSessionState;
  authStatus?: AuthStatus;
}): InitialAppRoute {
  if (authStatus) {
    if (authStatus === "AUTHENTICATED") {
      return "/(tabs)";
    }
    return onboardingComplete ? "/auth/login" : "/onboarding/welcome";
  }
  if (session?.status === "authenticated") {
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
  authStatus,
  galleryPreview = false,
}: {
  segments: readonly string[];
  onboardingComplete: boolean;
  authenticated?: boolean;
  authStatus?: AuthStatus;
  galleryPreview?: boolean;
}): InitialAppRoute | null {
  if (galleryPreview) {
    return null;
  }

  const topSegment = segments[0];
  const effectiveStatus: AuthStatus =
    authStatus ?? (authenticated ? "AUTHENTICATED" : "UNAUTHENTICATED");

  // During startup initialization, session validation, or fatal auth error,
  // RootNavigator renders the splash/loader/error UI instead of <Stack>.
  if (
    effectiveStatus === "INITIALIZING" ||
    effectiveStatus === "VALIDATING_SESSION" ||
    effectiveStatus === "ERROR"
  ) {
    return null;
  }

  // While user is actively submitting credentials on /auth/*, never allow
  // protected routes or redirect loops.
  if (effectiveStatus === "AUTHENTICATING") {
    if (topSegment && PROTECTED_SEGMENTS.has(topSegment)) {
      return "/auth/login";
    }
    return null;
  }

  // Let FinoraSplashScreen on "/" finish its entrance and perform initial routing.
  if (!topSegment) {
    return null;
  }

  if (effectiveStatus === "AUTHENTICATED") {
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
