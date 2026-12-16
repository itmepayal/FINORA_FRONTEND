import { Text, TextProps } from './Themed';
import { fontFamily } from '../theme';

export function MonoText(props: TextProps) {
  return <Text {...props} style={[props.style, { fontFamily: fontFamily.regular }]} />;
}
