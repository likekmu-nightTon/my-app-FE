import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Colors } from '@/constants/colors';

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['00', '0', 'del'],
] as const;
export type PadKey = (typeof ROWS)[number][number];

/** 직접 그린 숫자 키패드 (3열 × 4줄). 시스템 키보드를 쓰지 않는다. */
export function NumberPad({ onKey }: { onKey: (key: PadKey) => void }) {
  return (
    <View style={styles.grid}>
      {ROWS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((k) => (
            <Pressable
              key={k}
              onPress={() => onKey(k)}
              accessibilityRole="button"
              accessibilityLabel={k === 'del' ? '지우기' : k}
              style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
              {k === 'del' ? (
                <Icon name={{ ios: 'delete.left.fill', android: 'backspace' }} size={20} color={Colors.text} />
              ) : (
                <Text style={styles.keyText}>{k}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

/** 키 입력을 숫자 문자열에 적용. 앞자리 0 제거, 최대 maxDigits자리. */
export function applyPadKey(digits: string, key: PadKey, maxDigits = 9) {
  if (key === 'del') return digits.slice(0, -1);
  const next = (digits + key).replace(/^0+/, '');
  return next.length > maxDigits ? digits : next;
}

const styles = StyleSheet.create({
  grid: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  key: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 22,
    fontWeight: '600',
    color: Colors.text,
  },
  pressed: {
    backgroundColor: Colors.track,
  },
});
