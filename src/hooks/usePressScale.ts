import { useCallback, useMemo, useState } from "react";
import { Animated } from "react-native";

export function usePressScale(pressedScale = 0.96) {
  const [scale] = useState(() => new Animated.Value(1));

  const onPressIn = useCallback(() => {
    Animated.spring(scale, {
      toValue: pressedScale,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  }, [pressedScale, scale]);

  const onPressOut = useCallback(() => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();
  }, [scale]);

  return useMemo(
    () => ({ scale, onPressIn, onPressOut }),
    [scale, onPressIn, onPressOut],
  );
}
