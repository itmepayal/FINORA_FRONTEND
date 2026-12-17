import {
  Stack,
  router,
  useGlobalSearchParams,
  useSegments,
} from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { colors, sairaFonts, spacing, typography } from "../src/theme";
import { SairaText as Text } from "../src/components/SairaText";
import { FinoraLoader } from "../src/components/FinoraBrand";
import { FeedbackProvider } from "../src/components/FeedbackProvider";
import { AppState, View } from "react-native";
import { useEffect, useState } from "react";
import * as Notifications from "expo-notifications";
import { useTransactions } from "../src/store/transactions";
import {
  configureNotificationHandler,
  isAndroidExpoGo,
  registerForPushNotificationsAsync,
  resolveNotificationRoute,
  subscribeToPushTokenRotation,
} from "../src/services/notifications/pushNotifications.service";
import { useNotificationStore } from "../src/store/notifications/notifications.store";
import {
  getAuthSession,
  subscribeSessionChange,
} from "../src/features/auth/services/authSession.service";
import { subscribeOnboardingChange } from "../src/utils/onboarding";
import { resolveGuardRedirect } from "../src/utils/navigationGuard";
import { useLanguageStore } from "../src/i18n";
import { useAuthStore } from "../src/store/auth/auth.store";
import { useAccountsStore } from "../src/store/accounts/accounts.store";
import { Action, Card } from "../src/components/ui";
import {
  FirstAccountErrorState,
  FirstAccountSetupScreen,
  FirstAccountSkeleton,
} from "../src/features/accounts/screens/FirstAccountSetupScreen";
import { AppLockScreen, registerFinoraGate } from "../src/features/security";
import {
  isAppLockEnabled,
  isPinConfigured,
  subscribeAppLockChange,
} from "../src/features/security/services/appLock.service";

void SplashScreen.preventAutoHideAsync().catch((error: unknown) => {
  console.warn(
    "Could not hold the native splash screen while fonts load.",
    error,
  );
});

configureNotificationHandler();

export default function RootLayout() {
  const [loaded, error] = useFonts(sairaFonts);

  useEffect(() => {
    void useLanguageStore.getState().initLanguage();
  }, []);

  useEffect(() => {
    if (loaded || error) {
      if (error)
        console.error("Finora could not load the Saira font family.", error);
      void SplashScreen.hideAsync().catch((hideError: unknown) => {
        console.warn("Could not hide the native splash screen.", hideError);
      });
    }
  }, [loaded, error]);

  if (!loaded && !error) return null;
  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          padding: spacing.xl,
          backgroundColor: colors.background,
        }}
      >
        <Text
          accessibilityRole="alert"
          style={{
            color: colors.text,
            textAlign: "center",
            ...typography.bodyLarge,
          }}
        >
          Finora could not load its Saira fonts. Please restart the app after
          checking the installation.
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <FeedbackProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </FeedbackProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const segments = useSegments();
  const { gallery } = useGlobalSearchParams<{ gallery?: string }>();
  const galleryPreview = __DEV__ && gallery === "1";

  const [unlocked, setUnlocked] = useState(false);
  const [appLockOn, setAppLockOn] = useState(false);
  const [pinExists, setPinExists] = useState(false);
  const [lockChecked, setLockChecked] = useState(false);
  const [hydrated, setHydrated] = useState(() =>
    useTransactions.persist?.hasHydrated?.() ?? true,
  );
  const authStatus = useAuthStore((s) => s.status);
  const authError = useAuthStore((s) => s.error);
  const onboardingComplete = useAuthStore((s) => s.onboardingComplete);
  const authenticated = authStatus === "AUTHENTICATED";
  const authReady =
    authStatus !== "INITIALIZING" && authStatus !== "VALIDATING_SESSION";
  const [pendingNotificationRoute, setPendingNotificationRoute] = useState<
    string | null
  >(null);

  const accounts = useAccountsStore((s) => s.accounts);
  const accountsChecked = useAccountsStore((s) => s.accountsChecked);
  const isLoadingAccounts = useAccountsStore((s) => s.isLoading);
  const accountsError = useAccountsStore((s) => s.error);
  const fetchAccounts = useAccountsStore((s) => s.fetchAccounts);

  useEffect(() => {
    if (!authenticated || galleryPreview) return;
    if (!accountsChecked && !isLoadingAccounts && !accountsError) {
      void fetchAccounts();
    }
  }, [
    accountsChecked,
    accountsError,
    authenticated,
    fetchAccounts,
    galleryPreview,
    isLoadingAccounts,
  ]);

  useEffect(() => registerFinoraGate(setUnlocked), []);

  useEffect(() => {
    if (hydrated || !useTransactions.persist?.onFinishHydration) return;
    return useTransactions.persist.onFinishHydration(() => {
      setHydrated(true);
    });
  }, [hydrated]);

  useEffect(() => {
    void useAuthStore.getState().initialize();

    const unsubSession = subscribeSessionChange(() => {
      const currentStatus = useAuthStore.getState().status;
      if (
        currentStatus === "AUTHENTICATING" ||
        currentStatus === "VALIDATING_SESSION" ||
        currentStatus === "INITIALIZING"
      ) {
        return;
      }
      void getAuthSession()
        .then((session) => {
          const latestStatus = useAuthStore.getState().status;
          if (
            latestStatus === "AUTHENTICATING" ||
            latestStatus === "VALIDATING_SESSION"
          ) {
            return;
          }
          if (session.status !== "authenticated") {
            useAuthStore.getState().markUnauthenticated();
          } else if (latestStatus === "UNAUTHENTICATED") {
            void useAuthStore.getState().initialize(true);
          }
        })
        .catch(() => {
          useAuthStore.getState().markUnauthenticated();
        });
    });

    const unsubOnboarding = subscribeOnboardingChange(() => {
      void useAuthStore.getState().syncOnboarding();
    });

    return () => {
      unsubSession();
      unsubOnboarding();
    };
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([isAppLockEnabled(), isPinConfigured()])
      .then(([enabled, hasPin]) => {
        if (active) {
          setAppLockOn(enabled);
          setPinExists(hasPin);
          useTransactions.getState().setPreference("appLock", enabled);
          setLockChecked(true);
        }
      })
      .catch(() => {
        if (active) {
          setAppLockOn(false);
          setPinExists(false);
          useTransactions.getState().setPreference("appLock", false);
          setLockChecked(true);
        }
      });
    const unsubLock = subscribeAppLockChange((enabled) => {
      if (active) {
        setAppLockOn(enabled);
        void isPinConfigured().then((hasPin) => {
          if (active) setPinExists(hasPin);
        });
      }
    });
    return () => {
      active = false;
      unsubLock();
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background" && appLockOn) {
        setUnlocked(false);
      }
      if (state === "active" && authenticated) {
        void useNotificationStore.getState().fetchUnreadCount().catch(() => {});
        void useNotificationStore
          .getState()
          .fetchNotifications({ refresh: true })
          .catch(() => {});
        if (!isAndroidExpoGo() && !useNotificationStore.getState().registeredDeviceId) {
          void registerForPushNotificationsAsync().catch(() => {});
        }
      }
    });
    return () => subscription.remove();
  }, [appLockOn, authenticated]);

  useEffect(() => {
    if (!authenticated) return;
    void useNotificationStore.getState().fetchUnreadCount().catch(() => {});
    void useNotificationStore.getState().fetchPreferences().catch(() => {});
    if (isAndroidExpoGo()) {
      return;
    }
    void registerForPushNotificationsAsync().catch(() => {});
    return subscribeToPushTokenRotation();
  }, [authenticated]);

  useEffect(() => {
    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      if (authenticated) {
        void useNotificationStore.getState().fetchUnreadCount().catch(() => {});
        void useNotificationStore
          .getState()
          .fetchNotifications({ refresh: true })
          .catch(() => {});
      }
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as
          | Record<string, unknown>
          | undefined;
        const target = resolveNotificationRoute(data);
        if (target) {
          setPendingNotificationRoute(target);
        }
      },
    );

    void Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!response) return;
        const data = response.notification.request.content.data as
          | Record<string, unknown>
          | undefined;
        const target = resolveNotificationRoute(data);
        if (target) {
          setPendingNotificationRoute(target);
        }
      })
      .catch(() => {});

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [authenticated]);

  useEffect(() => {
    if (
      !hydrated ||
      !lockChecked ||
      !authReady ||
      !authenticated ||
      !onboardingComplete ||
      !accountsChecked ||
      accounts.length === 0 ||
      (appLockOn && !unlocked) ||
      !pendingNotificationRoute
    ) {
      return;
    }

    const routeToOpen = pendingNotificationRoute;
    const timer = setTimeout(() => {
      setPendingNotificationRoute(null);
      router.push(routeToOpen as never);
    }, 0);
    return () => clearTimeout(timer);
  }, [
    accounts.length,
    accountsChecked,
    appLockOn,
    authReady,
    authenticated,
    hydrated,
    lockChecked,
    onboardingComplete,
    pendingNotificationRoute,
    unlocked,
  ]);

  useEffect(() => {
    if (!hydrated || !lockChecked) return;
    const redirect = resolveGuardRedirect({
      segments,
      onboardingComplete,
      authStatus,
      galleryPreview,
    });
    if (redirect) {
      router.replace(redirect as never);
    }
  }, [
    authStatus,
    galleryPreview,
    hydrated,
    lockChecked,
    onboardingComplete,
    segments,
  ]);

  if (!hydrated || !lockChecked || authStatus === "INITIALIZING" || authStatus === "VALIDATING_SESSION") {
    const label =
      authStatus === "VALIDATING_SESSION"
        ? "Verifying session..."
        : "Restoring session...";
    return <FinoraLoader fullScreen label={label} />;
  }
  if (authStatus === "ERROR") {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          padding: spacing.xl,
          backgroundColor: colors.background,
        }}
      >
        <Card style={{ gap: spacing.md }}>
          <Text style={{ color: colors.text, ...typography.heading2 }}>
            Unable to verify session
          </Text>
          <Text style={{ color: colors.textMuted, ...typography.body }}>
            {authError || "Please check your internet connection and try again."}
          </Text>
          <Action
            title="Retry"
            onPress={() => void useAuthStore.getState().initialize(true)}
          />
          <Action
            title="Sign in again"
            secondary
            onPress={() => void useAuthStore.getState().signOutOnError()}
          />
        </Card>
      </View>
    );
  }
  if (appLockOn && !unlocked)
    return <AppLockScreen setup={!pinExists} />;
  if (authenticated && !galleryPreview) {
    if (!accountsChecked && accountsError) {
      return (
        <FirstAccountErrorState
          error={accountsError}
          onRetry={() => void fetchAccounts()}
        />
      );
    }
    if (!accountsChecked) {
      return <FirstAccountSkeleton />;
    }
    if (accounts.length === 0) {
      return <FirstAccountSetupScreen />;
    }
  }
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen
        name="add-transaction"
        options={{ presentation: "modal" }}
      />
    </Stack>
  );
}
