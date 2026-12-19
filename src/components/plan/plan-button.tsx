import { Pressable, StyleSheet, Text } from 'react-native';

import { Colors } from '@/constants/colors';

/** 지출 계획 흐름의 하단 고정 버튼. 비활성: 연회색 배경 + 회색 글씨, 눌러도 반응 없음 */
export function PlanButton({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.button, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={[styles.text, disabled && styles.textDisabled]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    backgroundColor: Colors.track,
  },
  text: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.surface,
  },
  textDisabled: {
    color: Colors.textSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
});
