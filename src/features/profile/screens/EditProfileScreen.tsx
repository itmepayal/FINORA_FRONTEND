import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Camera, ShieldCheck } from "lucide-react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { UserAvatar } from "../../../components/UserAvatar";
import { Action, Card, FormInput, Screen, Title } from "../../../components/ui";
import { useFeedback } from "../../../components/FeedbackProvider";
import {
  getAuthSession,
  getCachedUser,
  type CachedAuthUser,
} from "../../auth/services/authSession.service";
import { fetchMyProfile, updateMyProfile, uploadMyAvatar } from "../../../services/userApi.service";
import { useTranslation } from "../../../i18n";
import { colors, radius, spacing, typography } from "../../../theme";
import { styles as sharedStyles } from "../../../components/shared/ManagementScreenShared";
import { EditProfileSkeleton } from "../components/EditProfileSkeleton";

export function EditProfileScreen() {
  const { showMessage, toast } = useFeedback();
  const { t } = useTranslation();

  const [user, setUser] = useState<CachedAuthUser | null>(null);
  const [name, setName] = useState("");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [nameError, setNameError] = useState<string | undefined>();
  const [balanceError, setBalanceError] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarPreviewUri, setAvatarPreviewUri] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    let hasCached = false;
    try {
      const cached = await getCachedUser();
      if (cached) {
        hasCached = true;
        setUser(cached);
        setName(cached.name || cached.displayName || "");
        setOpeningBalance(String(cached.openingBalance ?? 0));
        setLoading(false);
      } else {
        setLoading(true);
      }
      const session = await getAuthSession();
      if (session.status === "authenticated") {
        const res = await fetchMyProfile();
        setUser(res.user);
        setName(res.user.name || res.user.displayName || "");
        setOpeningBalance(String(res.user.openingBalance ?? 0));
      }
    } catch (err) {
      if (!hasCached) {
        setLoadError(
          err instanceof Error ? err.message : "Could not load your profile.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async () => {
    const trimmed = name.trim();
    let hasError = false;

    if (trimmed.length < 2) {
      setNameError("Full name must be at least 2 characters.");
      hasError = true;
    } else {
      setNameError(undefined);
    }

    const parsedBalance = Number(openingBalance);
    if (!Number.isFinite(parsedBalance)) {
      setBalanceError("Opening balance must be a valid number.");
      hasError = true;
    } else {
      setBalanceError(undefined);
    }

    if (hasError) return;

    setSaving(true);
    try {
      const updated = await updateMyProfile({
        name: trimmed,
        displayName: trimmed,
        openingBalance: parsedBalance,
      });
      setUser(updated.user);
      toast.success(t("profile.profileUpdated"));
      if (router.canGoBack()) router.back();
      else router.replace("/screens/profile" as never);
    } catch (error) {
      showMessage({
        title: t("common.error"),
        message: error instanceof Error ? error.message : "Could not update profile.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePickAvatar = async () => {
    if (uploadingAvatar || saving) return;
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["image/jpeg", "image/png", "image/webp"],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      setAvatarPreviewUri(asset.uri);
      setUploadingAvatar(true);

      const updatedUser = await uploadMyAvatar({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType,
        size: asset.size,
        webFile: asset.file,
      });
      setUser(updatedUser);
      setAvatarPreviewUri(null);
      toast.success("Profile photo updated");
    } catch (error) {
      setAvatarPreviewUri(null);
      showMessage({
        title: t("common.error"),
        message: error instanceof Error ? error.message : "Could not upload profile photo.",
        variant: "error",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const displayName = name.trim() || user?.name || user?.displayName || t("profile.defaultName");
  const shownAvatarUri = avatarPreviewUri || user?.avatarUrl || null;

  return (
    <Screen>
      <Title title={t("profile.editProfile")} back fallback="/screens/profile" />

      {loading && !user ? (
        <EditProfileSkeleton />
      ) : loadError && !user ? (
        <Card style={{ alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xl }}>
          <Text style={sharedStyles.profileName}>Profile unavailable</Text>
          <Text style={[sharedStyles.muted, { textAlign: "center" }]}>{loadError}</Text>
          <View style={{ width: "100%", marginTop: spacing.xs }}>
            <Action title={t("common.retry")} onPress={() => void load()} />
          </View>
        </Card>
      ) : (
        <>
          <Card style={localStyles.heroCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              disabled={uploadingAvatar}
              onPress={() => void handlePickAvatar()}
              style={localStyles.avatarWrap}
            >
              <UserAvatar uri={shownAvatarUri} name={displayName} size={64} />
              <View style={localStyles.cameraBadge}>
                {uploadingAvatar ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <Camera size={12} color={colors.onPrimary} />
                )}
              </View>
            </Pressable>
            <Text style={sharedStyles.profileName}>{displayName}</Text>
            <Text style={sharedStyles.muted}>{user?.email || t("profile.notSignedIn")}</Text>
            <View style={localStyles.badge}>
              <ShieldCheck size={14} color={colors.primary} />
              <Text style={localStyles.badgeText}>
                {user?.authProvider === "google" ? "Google Account" : "Email & Password"}
              </Text>
            </View>
          </Card>

          <Card style={localStyles.formCard}>
            <FormInput
              label={t("profile.fullName")}
              required
              value={name}
              onChangeText={(v) => {
                setName(v);
                if (nameError) setNameError(undefined);
              }}
              error={nameError}
              editable={!loading && !saving}
              placeholder={t("profile.fullName")}
            />

            <FormInput
              label="Email"
              value={user?.email || ""}
              editable={false}
              description="Email is linked to your Finora account."
            />

            <FormInput
              label={t("profile.openingBalance")}
              value={openingBalance}
              onChangeText={(v) => {
                setOpeningBalance(v);
                if (balanceError) setBalanceError(undefined);
              }}
              error={balanceError}
              editable={!loading && !saving}
              keyboardType="numeric"
              placeholder="0"
            />
          </Card>

          <Action
            title={saving ? t("common.loading") : t("profile.saveProfile")}
            onPress={() => {
              if (!saving && !loading) void handleSave();
            }}
          />
        </>
      )}
    </Screen>
  );
}

const localStyles = StyleSheet.create({
  heroCard: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: spacing.xs,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  badgeText: {
    color: colors.primary,
    ...typography.caption,
  },
  formCard: {
    gap: spacing.md,
  },
  avatarWrap: {
    position: "relative",
    marginBottom: spacing.xs,
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.cardElevated,
  },
  cameraBadge: {
    position: "absolute",
    right: -2,
    bottom: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
});
