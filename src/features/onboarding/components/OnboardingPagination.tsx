import { useEffect, useState } from "react";
import { Animated, View } from "react-native";
import { colors } from "../../../theme";
import { onboardingStyles as styles } from "../styles/onboarding.styles";

function PaginationDot({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  const [width] = useState(() => new Animated.Value(active ? 24 : 6));

  useEffect(() => {
    Animated.timing(width, {
      toValue: active ? 24 : 6,
      duration: reducedMotion ? 0 : 220,
      useNativeDriver: false,
    }).start();
  }, [active, reducedMotion, width]);

  return (
    <Animated.View
      style={[
        styles.dot,
        {
          width,
          backgroundColor: active
            ? colors.onboarding.primary
            : colors.onboarding.border,
        },
      ]}
    />
  );
}

interface OnboardingPaginationProps {
  count: number;
  currentPage: number;
  reducedMotion: boolean;
}

export function OnboardingPagination({
  count,
  currentPage,
  reducedMotion,
}: OnboardingPaginationProps) {
  return (
    <View
      style={styles.pagination}
      accessible
      accessibilityLabel={`Page ${currentPage + 1} of ${count}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <PaginationDot
          key={index}
          active={index === currentPage}
          reducedMotion={reducedMotion}
        />
      ))}
    </View>
  );
}
