import { useState } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  type PressableProps,
  type PressableStateCallbackType,
  type ViewStyle,
} from "react-native";
import { usePressScale } from "../../hooks/usePressScale";

const NativeAnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type AnimatedPressableProps = PressableProps & {
  /** Dabne par kitna chhota ho (default 0.96) */
  pressedScale?: number;
};

export function AnimatedPressable({
  style,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  pressedScale = 0.96,
  ...props
}: AnimatedPressableProps) {
  const press = usePressScale(pressedScale);
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);

  // react-native-web ke type mein hovered required hai, isliye poora state banao.
  // Cast isliye hai ki native types mein `hovered` nahi hota.
  const state = { pressed, hovered } as PressableStateCallbackType;

  const resolved = typeof style === "function" ? style(state) : style;
  const flattened = (StyleSheet.flatten(resolved) ?? {}) as ViewStyle;

  const existingTransform = Array.isArray(flattened.transform)
    ? flattened.transform
    : [];

  return (
    <NativeAnimatedPressable
      {...props}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
        press.onPressIn();
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
        press.onPressOut();
      }}
      onHoverIn={(event) => {
        setHovered(true);
        onHoverIn?.(event);
      }}
      onHoverOut={(event) => {
        setHovered(false);
        onHoverOut?.(event);
      }}
      style={[
        flattened,
        { transform: [...existingTransform, { scale: press.scale }] },
      ]}
    />
  );
}
