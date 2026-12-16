import { useEffect, useRef, useState } from "react";
import type {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from "react-native";
import { router } from "expo-router";
import { useFeedback } from "../../../components/FeedbackProvider";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { setOnboardingComplete } from "../services/onboardingStorage.service";

export function useOnboarding({
  initialIndex,
  slideCount,
  galleryPreview,
  width,
}: {
  initialIndex: number;
  slideCount: number;
  galleryPreview: boolean;
  width: number;
}) {
  const { showMessage } = useFeedback();
  const reducedMotion = useReducedMotion();
  const [page, setPage] = useState(initialIndex);
  const scrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ x: initialIndex * width, animated: false });
  }, [initialIndex, width]);

  const goToPage = (nextPage: number) => {
    const index = Math.max(0, Math.min(slideCount - 1, nextPage));
    setPage(index);
    scrollRef.current?.scrollTo({ x: index * width, animated: !reducedMotion });
  };

  const finishOnboarding = async () => {
    if (galleryPreview) {
      router.back();
      return;
    }
    try {
      await setOnboardingComplete();
      router.replace("/auth/login");
    } catch {
      showMessage({
        title: "Couldn’t save your progress",
        message:
          "Please try again. Your onboarding completion has not been saved.",
        variant: "error",
      });
    }
  };

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setPage(
      Math.max(
        0,
        Math.min(
          slideCount - 1,
          Math.round(event.nativeEvent.contentOffset.x / width),
        ),
      ),
    );
  };

  return {
    page,
    scrollRef,
    reducedMotion,
    goToPage,
    finishOnboarding,
    onScrollEnd,
  };
}
