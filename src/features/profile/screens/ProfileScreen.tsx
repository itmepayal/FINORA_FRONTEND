import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  CircleHelp,
  HandCoins,
  KeyRound,
  Paperclip,
  Shield,
  Sparkles,
  TrendingUp,
  UserRound,
  Wallet,
} from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { UserAvatar } from "../../../components/UserAvatar";
import { Action, Card, RowLink, Screen, Title } from "../../../components/ui";
import { useTransactions } from "../../../store/transactions";
import {
  getAuthSession,
  getCachedUser,
  subscribeCachedUserChange,
  type CachedAuthUser,
} from "../../auth/services/authSession.service";
import {
  fetchMyProfile,
  logoutCurrentSession,
} from "../../../services/userApi.service";
import {
  computeStreakSummary,
  toLocalDateKey,
} from "../../streak/utils/streakCalculator";
import { useTranslation } from "../../../i18n";
import { colors, spacing } from "../../../theme";
import { styles } from "../../../components/shared/ManagementScreenShared";
import { ProfileSkeleton } from "../components/ProfileSkeleton";

export function ProfileScreen() {
  const { t } = useTranslation();
  const transactions = useTransactions((state) => state.transactions);
  const entries = transactions.length;
  const goals = useTransactions((state) => state.goals.length);
  const currentStreak = useMemo(() => {
    const dates = transactions.map((tx) => toLocalDateKey(new Date(tx.date)));
    return computeStreakSummary(dates).currentStreak;
  }, [transactions]);

  const [user, setUser] = useState<CachedAuthUser | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadProfile = useCallback(async (isRefresh = false) => {
    setLoadError(null);
    const cached = await getCachedUser();
    if (cached) {
      setUser(cached);
      setInitialLoading(false);
    }

    const session = await getAuthSession();
    if (session.status !== "authenticated") {
      setInitialLoading(false);
      setRefreshing(false);
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoadingProfile(true);
    try {
      const res = await fetchMyProfile();
      setUser(res.user);
    } catch (err) {
      if (!cached && !isRefresh) {
        setLoadError(
          err instanceof Error ? err.message : "Could not load your profile.",
        );
      }
    } finally {
      setLoadingProfile(false);
      setRefreshing(false);
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    return subscribeCachedUserChange((updatedUser) => {
      setUser(updatedUser);
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadProfile();
    }, [loadProfile]),
  );

  if (initialLoading && !user) {
    return <ProfileSkeleton />;
  }

  if (loadError && !user) {
    return (
      <Screen>
        <Title title={t("profile.title")} back fallback="/(tabs)" />
        <Card
          style={{
            alignItems: "center",
            gap: spacing.sm,
            paddingVertical: spacing.xl,
          }}
        >
          <Text style={styles.profileName}>Profile unavailable</Text>
          <Text style={[styles.muted, { textAlign: "center" }]}>
            {loadError}
          </Text>
          <View style={{ width: "100%", marginTop: spacing.xs }}>
            <Action title="Retry" onPress={() => void loadProfile()} />
          </View>
        </Card>
      </Screen>
    );
  }

  const displayName =
    user?.name || user?.displayName || t("profile.defaultName");

  const menu = [
    {
      label: t("profile.editProfile"),
      icon: <UserRound size={17} color={colors.textSecondary} />,
      onPress: () => router.push("/screens/edit-profile" as never),
    },
    {
      label: t("profile.securitySessions"),
      icon: <KeyRound size={17} color={colors.textSecondary} />,
      onPress: () => router.push("/screens/security" as never),
    },
    {
      label: t("profile.accounts"),
      icon: <Wallet size={17} color={colors.textSecondary} />,
      onPress: () => router.push("/screens/accounts" as never),
    },
    {
      label: "Wealth & net worth",
      icon: <TrendingUp size={17} color={colors.textSecondary} />,
      onPress: () => router.push("/screens/wealth" as never),
    },
    {
      label: "Receipts & attachments",
      icon: <Paperclip size={17} color={colors.textSecondary} />,
      onPress: () => router.push("/screens/attachments" as never),
    },
    {
      label: t("profile.premium"),
      icon: <Sparkles size={17} color={colors.textSecondary} />,
      onPress: () => router.push("/screens/premium" as never),
    },
    {
      label: t("profile.splitUdhaar"),
      icon: <HandCoins size={17} color={colors.textSecondary} />,
      onPress: () => router.push("/screens/split-udhaar" as never),
    },
    {
      label: t("profile.privacy"),
      icon: <Shield size={17} color={colors.textSecondary} />,
      onPress: () => router.push("/screens/settings" as never),
    },
    {
      label: t("profile.helpSupport"),
      icon: <CircleHelp size={17} color={colors.textSecondary} />,
      onPress: () => router.push("/screens/help" as never),
    },
  ];

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadProfile(true)}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Title title={t("profile.title")} back fallback="/(tabs)" />
      <View style={styles.profileHeader}>
        <UserAvatar
          uri={user?.avatarUrl}
          name={displayName}
          size={64}
          style={{ marginBottom: spacing.sm }}
        />
        <Text style={styles.profileName}>{displayName}</Text>
        <Text style={styles.muted}>
          {loadingProfile
            ? t("common.loading")
            : user?.email || t("profile.notSignedIn")}
        </Text>
      </View>

      <View style={styles.threeCols}>
        <Card style={styles.stat}>
          <Text style={styles.statValue}>{entries}</Text>
          <Text style={styles.muted}>{t("profile.entries")}</Text>
        </Card>
        <Card style={styles.stat}>
          <Text style={styles.statValue}>{goals}</Text>
          <Text style={styles.muted}>{t("profile.goals")}</Text>
        </Card>
        <Pressable
          style={{ flex: 1 }}
          accessibilityRole="button"
          onPress={() => router.push("/screens/day-streak" as never)}
        >
          <Card style={styles.stat}>
            <Text style={styles.statValue}>{currentStreak}</Text>
            <Text style={styles.muted}>{t("profile.dayStreak")}</Text>
          </Card>
        </Pressable>
      </View>

      <Card style={{ paddingVertical: spacing.xs }}>
        {menu.map((item, idx, arr) => (
          <RowLink
            key={item.label}
            title={item.label}
            icon={item.icon}
            last={idx === arr.length - 1}
            onPress={item.onPress}
          />
        ))}
      </Card>

      <Action
        title={t("profile.logOut")}
        destructive
        onPress={async () => {
          const session = await getAuthSession();
          if (session.status !== "authenticated") {
            router.replace("/auth/login" as never);
            return;
          }
          await logoutCurrentSession();
          router.replace("/auth/login" as never);
        }}
      />
    </Screen>
  );
}
