import { create } from "zustand";
import {
  clearAuthSession,
  getAuthSession,
  getRefreshToken,
} from "../../features/auth/services/authSession.service";
import { ApiClientError, attemptTokenRefresh } from "../../services/apiClient";
import { fetchMyProfile } from "../../services/userApi.service";
import {
  getOnboardingComplete,
  setOnboardingComplete,
} from "../../utils/onboarding";
import { useAccountsStore } from "../accounts/accounts.store";
import { useTransactionStore } from "../transaction/transaction.store";

export type AuthStatus =
  | "INITIALIZING"
  | "UNAUTHENTICATED"
  | "AUTHENTICATING"
  | "VALIDATING_SESSION"
  | "AUTHENTICATED"
  | "ERROR";

interface AuthStoreState {
  status: AuthStatus;
  error: string | null;
  onboardingComplete: boolean;
  initialize: (force?: boolean) => Promise<AuthStatus>;
  beginAuthentication: () => void;
  completeAuthentication: () => Promise<AuthStatus>;
  cancelAuthentication: () => void;
  markUnauthenticated: () => void;
  syncOnboarding: () => Promise<boolean>;
  signOutOnError: () => Promise<void>;
}

let activeInitPromise: Promise<AuthStatus> | null = null;

function isUnauthorizedError(err: unknown): boolean {
  return (
    err instanceof ApiClientError && (err.status === 401 || err.status === 403)
  );
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  status: "INITIALIZING",
  error: null,
  onboardingComplete: false,

  syncOnboarding: async () => {
    const done = await getOnboardingComplete().catch(() => false);
    set({ onboardingComplete: done });
    return done;
  },

  initialize: async (force = false) => {
    if (activeInitPromise && !force) {
      return activeInitPromise;
    }

    const current = get().status;
    if (
      !force &&
      (current === "AUTHENTICATED" || current === "AUTHENTICATING")
    ) {
      return current;
    }

    const run = (async (): Promise<AuthStatus> => {
      set({ status: "INITIALIZING", error: null });

      const onboardingDone = await getOnboardingComplete().catch(() => false);
      let session = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
        reason: "invalid" as const,
      }));

      if (session.status !== "authenticated") {
        const refreshToken = await getRefreshToken().catch(() => null);
        if (refreshToken) {
          set({
            status: "VALIDATING_SESSION",
            onboardingComplete: onboardingDone,
          });
          const refreshed = await attemptTokenRefresh().catch(() => null);
          if (refreshed) {
            session = await getAuthSession().catch(() => ({
              status: "unauthenticated" as const,
              reason: "invalid" as const,
            }));
          }
        }
      }

      if (session.status !== "authenticated") {
        useAccountsStore.getState().resetStore();
        set({
          status: "UNAUTHENTICATED",
          onboardingComplete: onboardingDone,
          error: null,
        });
        return "UNAUTHENTICATED";
      }

      set({
        status: "VALIDATING_SESSION",
        onboardingComplete: onboardingDone,
        error: null,
      });

      try {
        await fetchMyProfile();
        if (!onboardingDone) {
          await setOnboardingComplete().catch(() => {});
        }
        await useAccountsStore.getState().fetchAccounts();
        set({
          status: "AUTHENTICATED",
          onboardingComplete: true,
          error: null,
        });
        return "AUTHENTICATED";
      } catch (err) {
        const latestSession = await getAuthSession().catch(() => ({
          status: "unauthenticated" as const,
          reason: "invalid" as const,
        }));
        if (
          isUnauthorizedError(err) ||
          latestSession.status !== "authenticated"
        ) {
          await clearAuthSession().catch(() => {});
          useAccountsStore.getState().resetStore();
          useTransactionStore.getState().resetStore();
          set({
            status: "UNAUTHENTICATED",
            onboardingComplete: onboardingDone,
            error: null,
          });
          return "UNAUTHENTICATED";
        }

        const msg =
          err instanceof Error
            ? err.message
            : "Unable to verify your session. Please check your connection.";
        set({
          status: "ERROR",
          onboardingComplete: onboardingDone,
          error: msg,
        });
        return "ERROR";
      }
    })();

    activeInitPromise = run.finally(() => {
      activeInitPromise = null;
    });
    return activeInitPromise;
  },

  beginAuthentication: () => {
    set({ status: "AUTHENTICATING", error: null });
  },

  completeAuthentication: async () => {
    set({ status: "VALIDATING_SESSION", error: null });
    try {
      await setOnboardingComplete().catch(() => {});
      await useAccountsStore.getState().fetchAccounts();
      set({
        status: "AUTHENTICATED",
        onboardingComplete: true,
        error: null,
      });
      return "AUTHENTICATED";
    } catch (err) {
      const latestSession = await getAuthSession().catch(() => ({
        status: "unauthenticated" as const,
        reason: "invalid" as const,
      }));
      if (
        isUnauthorizedError(err) ||
        latestSession.status !== "authenticated"
      ) {
        useAccountsStore.getState().resetStore();
        set({
          status: "UNAUTHENTICATED",
          error: null,
        });
        return "UNAUTHENTICATED";
      }

      set({
        status: "AUTHENTICATED",
        onboardingComplete: true,
        error: null,
      });
      return "AUTHENTICATED";
    }
  },

  cancelAuthentication: () => {
    if (get().status === "AUTHENTICATING") {
      set({ status: "UNAUTHENTICATED", error: null });
    }
  },

  markUnauthenticated: () => {
    useAccountsStore.getState().resetStore();
    useTransactionStore.getState().resetStore();
    set({ status: "UNAUTHENTICATED", error: null });
  },

  signOutOnError: async () => {
    await clearAuthSession().catch(() => {});
    useAccountsStore.getState().resetStore();
    useTransactionStore.getState().resetStore();
    set({ status: "UNAUTHENTICATED", error: null });
  },
}));
