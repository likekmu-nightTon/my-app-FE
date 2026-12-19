import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

type IconName = Exclude<SymbolViewProps['name'], string>;

type IconProps = {
  /** iOS: SF Symbol, Android/web: Material Symbol */
  name: Required<Pick<IconName, 'ios' | 'android'>>;
  size?: number;
  color?: ColorValue;
};

export function Icon({ name, size = 20, color }: IconProps) {
  return (
    <SymbolView
      name={{ ios: name.ios, android: name.android, web: name.android }}
      size={size}
      tintColor={color}
      weight="semibold"
    />
  );
}
