import { View } from "react-native";
import {
  PrimaryButton,
  SecondaryButton,
} from "../../../components/buttons/ButtonVariants";
import { onboardingStyles as styles } from "../styles/onboarding.styles";
import { OnboardingPagination } from "./OnboardingPagination";

interface OnboardingFooterProps {
  page: number;
  slideCount: number;
  reducedMotion: boolean;
  galleryPreview: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onFinish: () => void;
}

export function OnboardingFooter({
  page,
  slideCount,
  reducedMotion,
  galleryPreview,
  onPrevious,
  onNext,
  onFinish,
}: OnboardingFooterProps) {
  const isFirst = page === 0;
  const isLast = page === slideCount - 1;
  return (
    <View style={styles.bottom}>
      <OnboardingPagination
        count={slideCount}
        currentPage={page}
        reducedMotion={reducedMotion}
      />
      <View style={styles.buttonRow}>
        {!isFirst ? (
          <SecondaryButton
            title="Previous"
            onPress={onPrevious}
            style={{ flex: 1 }}
          />
        ) : null}
        <PrimaryButton
          title={
            isLast ? (galleryPreview ? "Done" : "Get Started") : "Continue"
          }
          onPress={isLast ? onFinish : onNext}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}
