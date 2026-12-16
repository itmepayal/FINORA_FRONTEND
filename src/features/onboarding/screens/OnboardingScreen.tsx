import { useState } from "react";
import { Animated, Pressable, useWindowDimensions, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { FinoraLogo } from "../../../components/FinoraBrand";
import { ScreenBackground } from "../../../components/layout/ScreenPrimitives";
import { SairaText } from "../../../components/SairaText";
import { OnboardingFooter } from "../components/OnboardingFooter";
import { OnboardingSlide } from "../components/OnboardingSlide";
import { ONBOARDING_SLIDES } from "../data/onboardingSlides";
import { useOnboarding } from "../hooks/useOnboarding";
import { onboardingStyles as styles } from "../styles/onboarding.styles";

export function OnboardingScreen() {
  const { step, gallery } = useLocalSearchParams<{
    step?: string;
    gallery?: string;
  }>();
  const { width, height } = useWindowDimensions();
  const parsed = Number(step);
  const initialIndex =
    Number.isFinite(parsed) && parsed >= 1
      ? Math.min(ONBOARDING_SLIDES.length - 1, Math.floor(parsed) - 1)
      : 0;
  const galleryPreview = gallery === "1";
  const illustrationSize = Math.min(width * 0.62, height * 0.31, 250);

  const [scrollX] = useState(() => new Animated.Value(initialIndex * width));

  const {
    page,
    scrollRef,
    reducedMotion,
    goToPage,
    finishOnboarding,
    onScrollEnd,
  } = useOnboarding({
    initialIndex,
    slideCount: ONBOARDING_SLIDES.length,
    galleryPreview,
    width,
  });

  return (
    <ScreenBackground glow>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <FinoraLogo
              markSize={28}
              wordmark={false}
              animated={false}
              idleLoop={false}
            />
            <SairaText style={styles.brandWordmark}>finora</SairaText>
          </View>
          <Pressable
            style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
            onPress={finishOnboarding}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={galleryPreview ? "Back" : "Skip onboarding"}
          >
            <SairaText style={styles.skipText}>
              {galleryPreview ? "Back" : "Skip"}
            </SairaText>
          </Pressable>
        </View>

        <Animated.ScrollView
          ref={scrollRef as never}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true },
          )}
          onMomentumScrollEnd={onScrollEnd}
          style={styles.slides}
        >
          {ONBOARDING_SLIDES.map((item, index) => (
            <OnboardingSlide
              key={item.id}
              item={item}
              index={index}
              width={width}
              illustrationSize={illustrationSize}
              scrollX={scrollX}
              reducedMotion={reducedMotion}
            />
          ))}
        </Animated.ScrollView>

        <OnboardingFooter
          page={page}
          slideCount={ONBOARDING_SLIDES.length}
          reducedMotion={reducedMotion}
          galleryPreview={galleryPreview}
          onPrevious={() => goToPage(page - 1)}
          onNext={() => goToPage(page + 1)}
          onFinish={finishOnboarding}
        />
      </SafeAreaView>
    </ScreenBackground>
  );
}
