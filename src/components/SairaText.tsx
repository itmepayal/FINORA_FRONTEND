import { forwardRef, type ComponentRef } from "react";
import {
  Text as NativeText,
  TextInput as NativeTextInput,
  type TextInputProps,
  type TextProps,
} from "react-native";
import { fontFamily } from "../theme/typography";

/** Text that defaults to the registered Saira regular face. */
export const SairaText = forwardRef<ComponentRef<typeof NativeText>, TextProps>(function SairaText(
  { style, ...props },
  ref,
) {
  return <NativeText ref={ref} {...props} style={[{ fontFamily: fontFamily.regular }, style]} />;
});

/** TextInput that defaults to Saira regular without overriding caller styling. */
export const SairaTextInput = forwardRef<ComponentRef<typeof NativeTextInput>, TextInputProps>(function SairaTextInput(
  { style, ...props },
  ref,
) {
  return <NativeTextInput ref={ref} {...props} style={[{ fontFamily: fontFamily.regular }, style]} />;
});
