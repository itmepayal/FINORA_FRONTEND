import { SairaText as Text } from "../SairaText";
import { Pressable, StyleSheet } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { colors, spacing, typography } from "../../theme";

/** Preview-only return control; normal application navigation is unchanged. */
export function DevGalleryBack() {
  const { gallery } = useLocalSearchParams<{ gallery?: string }>();
  if (!__DEV__ || gallery !== "1") return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back to screen gallery"
      onPress={() => router.back()}
      style={styles.button}
    >
      <Text style={styles.label}>‹  Screen gallery</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignSelf: "flex-start", minHeight: 36, justifyContent: "center", paddingHorizontal: spacing.sm },
  label: { color: colors.primary, ...typography.bodyMedium },
});
