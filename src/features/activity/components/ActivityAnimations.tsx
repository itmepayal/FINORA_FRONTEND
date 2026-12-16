import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Animated, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import { SairaText as Text } from "../../../components/SairaText";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { ACTIVITY_EASE, STAGGER_MAX, STAGGER_STEP } from "../activityStyles";

export function AnimatedHeight({ bleed = 0, children }: { bleed?: number; children: ReactNode }) {
  const [height] = useState(() => new Animated.Value(0));
  const reducedMotion = useReducedMotion();
  const measured = useRef(0);
  const [ready, setReady] = useState(false);

  const onLayout = (event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.height);
    if (next <= 0 || next === measured.current) return;
    if (measured.current === 0) {
      height.setValue(next);
      measured.current = next;
      setReady(true);
      return;
    }
    measured.current = next;
    if (reducedMotion) {
      height.setValue(next);
      return;
    }
    Animated.timing(height, { toValue: next, duration: 240, easing: ACTIVITY_EASE, useNativeDriver: false }).start();
  };

  return (
    <Animated.View style={[{ overflow: "hidden", marginHorizontal: -bleed }, ready ? { height } : null]}>
      <View onLayout={onLayout} style={ready ? { position: "absolute", top: 0, left: bleed, right: bleed } : { marginHorizontal: bleed }}>
        {children}
      </View>
    </Animated.View>
  );
}

export function Reveal({ trigger, index = 0, style, children }: { trigger: string; index?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [anim] = useState(() => new Animated.Value(0));
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (reducedMotion) {
      anim.setValue(1);
      return;
    }
    anim.setValue(0);
    const animation = Animated.timing(anim, {
      toValue: 1,
      duration: 260,
      delay: Math.min(index, STAGGER_MAX) * STAGGER_STEP,
      easing: ACTIVITY_EASE,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim, reducedMotion, trigger]);

  return (
    <Animated.View style={[style, { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

type AnimatedAmountProps = Omit<ComponentProps<typeof Text>, "children"> & {
  value: number;
  format: (value: number) => string;
};

export function AnimatedAmount({ value, format, ...textProps }: AnimatedAmountProps) {
  const [anim] = useState(() => new Animated.Value(0));
  const [display, setDisplay] = useState(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      anim.setValue(value);
      return;
    }
    const id = anim.addListener(({ value: current }) => setDisplay(current));
    return () => anim.removeListener(id);
  }, [anim, reducedMotion, value]);

  useEffect(() => {
    if (reducedMotion) {
      anim.setValue(value);
      return;
    }
    const animation = Animated.timing(anim, { toValue: value, duration: 520, easing: ACTIVITY_EASE, useNativeDriver: false });
    animation.start(({ finished }) => { if (finished) setDisplay(value); });
    return () => animation.stop();
  }, [anim, reducedMotion, value]);

  return <Text {...textProps}>{format(reducedMotion ? value : display)}</Text>;
}
