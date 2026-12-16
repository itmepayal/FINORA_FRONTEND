import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { SairaText as Text } from "./SairaText";
import { colors, fontFamily } from "../theme";

export interface UserAvatarProps {
  uri?: string | null;
  name?: string | null;
  size?: number;
  variant?: "solid" | "soft";
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

/**
 * Displays the user's Cloudinary/remote avatar with a loading indicator,
 * error fallback, and initials placeholder when no valid avatar URL exists.
 */
export function UserAvatar({
  uri,
  name,
  size = 64,
  variant = "solid",
  style,
  textStyle,
}: UserAvatarProps) {
  const normalizedUri = typeof uri === "string" && uri.trim().length > 0 ? uri.trim() : null;
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const [loadingUri, setLoadingUri] = useState<string | null>(null);

  useEffect(() => {
    if (normalizedUri && normalizedUri !== failedUri) {
      setFailedUri(null);
    }
  }, [normalizedUri, failedUri]);

  const showImage = Boolean(normalizedUri && failedUri !== normalizedUri);
  const isLoading = Boolean(showImage && loadingUri === normalizedUri);
  const initial = (name?.trim().charAt(0) || "F").toUpperCase();
  const radius = size / 2;
  const fontSize = Math.round(size * 0.34);

  return (
    <View
      style={[
        styles.base,
        variant === "soft" ? styles.soft : styles.solid,
        { width: size, height: size, borderRadius: radius },
        style,
      ]}
    >
      {showImage && normalizedUri ? (
        <>
          <Image
            source={{ uri: normalizedUri }}
            style={{ width: size, height: size, borderRadius: radius }}
            contentFit="cover"
            onLoadStart={() => setLoadingUri(normalizedUri)}
            onLoad={() => setLoadingUri(null)}
            onError={() => {
              setLoadingUri(null);
              setFailedUri(normalizedUri);
            }}
          />
          {isLoading ? (
            <View style={[styles.loadingOverlay, { borderRadius: radius }]}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null}
        </>
      ) : (
        <Text
          style={[
            variant === "soft" ? styles.softText : styles.solidText,
            { fontSize },
            textStyle,
          ]}
        >
          {initial}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  solid: {
    backgroundColor: colors.primary,
  },
  soft: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  solidText: {
    color: colors.onPrimary,
    fontFamily: fontFamily.semiBold,
  },
  softText: {
    color: colors.primary,
    fontFamily: fontFamily.bold,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.cardElevated,
    alignItems: "center",
    justifyContent: "center",
  },
});
