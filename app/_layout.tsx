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
import {
  getOnboardingComplete,
  subscribeOnboardingChange,
} from "../src/utils/onboarding";
import { resolveGuardRedirect } from "../src/utils/navigationGuard";
import { useLanguageStore } from "../src/i18n";
import { fetchMyProfile } from "../src/services/userApi.service";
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
  const [authReady, setAuthReady] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [pendingNotificationRoute, setPendingNotificationRoute] = useState<
    string | null
  >(null);

  useEffect(() => registerFinoraGate(setUnlocked), []);

  useEffect(() => {
    if (hydrated || !useTransactions.persist?.onFinishHydration) return;
    return useTransactions.persist.onFinishHydration(() => {
      setHydrated(true);
    });
  }, [hydrated]);

  useEffect(() => {
    let active = true;
    const syncAccessState = () => {
      void Promise.all([
        getOnboardingComplete().catch(() => false),
        getAuthSession().catch(() => ({
          status: "unauthenticated" as const,
          reason: "invalid" as const,
        })),
      ]).then(([done, session]) => {
        if (active) {
          setOnboardingComplete(done);
          const isAuth = session.status === "authenticated";
          setAuthenticated(isAuth);
          setAuthReady(true);
          if (isAuth) {
            void fetchMyProfile().catch(() => {});
          }
        }
      });
    };
    syncAccessState();
    const unsubSession = subscribeSessionChange(syncAccessState);
    const unsubOnboarding = subscribeOnboardingChange(syncAccessState);
    return () => {
      active = false;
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
      (appLockOn && !unlocked) ||
      !pendingNotificationRoute
    ) {
      return;
    }

    const routeToOpen = pendingNotificationRoute;
    setPendingNotificationRoute(null);
    router.push(routeToOpen as never);
  }, [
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
    if (!hydrated || !lockChecked || !authReady) return;
    const redirect = resolveGuardRedirect({
      segments,
      onboardingComplete,
      authenticated,
      galleryPreview,
    });
    if (redirect) {
      router.replace(redirect as never);
    }
  }, [
    authReady,
    authenticated,
    galleryPreview,
    hydrated,
    lockChecked,
    onboardingComplete,
    segments,
  ]);

  if (!hydrated || !lockChecked || !authReady) {
    return <FinoraLoader fullScreen label="Restoring session..." />;
  }
  if (appLockOn && !unlocked)
    return <AppLockScreen setup={!pinExists} />;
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
