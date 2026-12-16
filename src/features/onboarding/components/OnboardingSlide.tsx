import { Animated, View } from "react-native";
import { SairaText } from "../../../components/SairaText";
import { colors } from "../../../theme";
import { onboardingStyles as styles } from "../styles/onboarding.styles";
import type { OnboardingSlideItem } from "../types/onboarding.types";
import { OnboardingIllustration } from "./OnboardingIllustration";

interface OnboardingSlideProps {
  item: OnboardingSlideItem;
  index: number;
  width: number;
  illustrationSize: number;
  scrollX: Animated.Value;
  reducedMotion: boolean;
}

export function OnboardingSlide({
  item,
  index,
  width,
  illustrationSize,
  scrollX,
  reducedMotion,
}: OnboardingSlideProps) {
  const Icon = item.icon;
  const range = [(index - 1) * width, index * width, (index + 1) * width];

  const illustrationMotion = reducedMotion
    ? undefined
    : {
        opacity: scrollX.interpolate({
          inputRange: range,
          outputRange: [0, 1, 0],
          extrapolate: "clamp",
        }),
        transform: [
          {
            scale: scrollX.interpolate({
              inputRange: range,
              outputRange: [0.9, 1, 0.9],
              extrapolate: "clamp",
            }),
          },
        ],
      };

  const copyMotion = reducedMotion
    ? undefined
    : {
        opacity: scrollX.interpolate({
          inputRange: range,
          outputRange: [0, 1, 0],
          extrapolate: "clamp",
        }),
        transform: [
          {
            translateX: scrollX.interpolate({
              inputRange: range,
              outputRange: [width * 0.2, 0, -width * 0.2],
              extrapolate: "clamp",
            }),
          },
        ],
      };

  return (
    <View style={[styles.slide, { width }]}>
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.illustration,
          {
            width: illustrationSize,
            height: illustrationSize,
            borderRadius: illustrationSize / 2,
          },
          illustrationMotion,
        ]}
      >
        <OnboardingIllustration kind={item.art} size={illustrationSize} />
        <View style={styles.iconBadge}>
          <Icon size={18} color={colors.onboarding.primary} strokeWidth={2.2} />
        </View>
      </Animated.View>

      <Animated.View style={[styles.copy, copyMotion]}>
        <SairaText style={styles.heading}>{item.title}</SairaText>
        <SairaText style={styles.description}>{item.description}</SairaText>
      </Animated.View>
    </View>
  );
}
