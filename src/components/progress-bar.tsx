import { StyleSheet, View, type ColorValue } from 'react-native';

import { Colors } from '@/constants/colors';

type ProgressBarProps = {
  /** 0 ~ 1. 범위를 벗어나면 잘라서 그린다. */
  ratio: number;
  color: ColorValue;
  height?: number;
};

export function ProgressBar({ ratio, color, height = 10 }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      {clamped > 0 && (
        <View
          style={[
            styles.fill,
            { width: `${clamped * 100}%`, backgroundColor: color, borderRadius: height / 2 },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: Colors.track,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
