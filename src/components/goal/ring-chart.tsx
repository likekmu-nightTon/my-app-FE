import type { ReactNode } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';

export type RingSegment = {
  /** 0 ~ 1 */
  ratio: number;
  color: ColorValue;
};

type RingChartProps = {
  size: number;
  thickness: number;
  /** 링 바탕(나머지 구간) 색 */
  trackColor: ColorValue;
  /** 12시 방향에서 시계 방향으로 차례대로 이어 그린다 */
  segments: RingSegment[];
  children?: ReactNode;
};

/**
 * react-native-svg 없이 View 회전으로 그리는 도넛 차트.
 * 한 구간(180° 이하)은 "왼쪽 반원 링"을 회전시킨 뒤 오른쪽 절반으로 잘라 만든다.
 * 180°보다 큰 구간은 두 조각으로 나눠 그린다.
 */
export function RingChart({ size, thickness, trackColor, segments, children }: RingChartProps) {
  const arcs: { start: number; sweep: number; color: ColorValue }[] = [];
  let cursor = 0;
  segments.forEach((s) => {
    let sweep = Math.max(0, Math.min(1 - cursor, s.ratio)) * 360;
    let start = cursor * 360;
    cursor += sweep / 360;
    while (sweep > 0.01) {
      const part = Math.min(180, sweep);
      arcs.push({ start, sweep: part, color: s.color });
      start += part;
      sweep -= part;
    }
  });

  const ring = { width: size, height: size, borderRadius: size / 2, borderWidth: thickness };
  const half = { width: size / 2, height: size };

  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.abs, ring, { borderColor: trackColor }]} />
      {arcs.map((arc, i) => (
        <View
          key={i}
          style={[styles.abs, { width: size, height: size, transform: [{ rotate: `${arc.start}deg` }] }]}>
          {/* 오른쪽 절반만 보이게 */}
          <View style={[styles.abs, styles.clip, half, { left: size / 2 }]}>
            <View
              style={[
                styles.abs,
                { left: -size / 2, width: size, height: size, transform: [{ rotate: `${arc.sweep}deg` }] },
              ]}>
              {/* 왼쪽 반원 링 */}
              <View style={[styles.abs, styles.clip, half]}>
                <View style={[styles.abs, ring, { borderColor: arc.color }]} />
              </View>
            </View>
          </View>
        </View>
      ))}
      <View style={[styles.abs, styles.center, { width: size, height: size }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  clip: {
    overflow: 'hidden',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
