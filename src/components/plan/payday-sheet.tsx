import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { Icon } from '@/components/icon';
import { Colors } from '@/constants/colors';
import type { FixedCycle } from '@/data/plan-mock';
import { paydayLabel, paydayOptions } from '@/utils/plan';

type Props = {
  visible: boolean;
  cycle: FixedCycle;
  value: number;
  onClose: () => void;
  onSelect: (value: number) => void;
};

/** [고정 추가] 결제일 선택 목록 시트 */
export function PaydaySheet({ visible, cycle, value, onClose, onSelect }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text style={styles.title}>결제일</Text>
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {paydayOptions(cycle).map((v) => {
          const on = v === value;
          return (
            <Pressable
              key={v}
              onPress={() => onSelect(v)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
              <Text style={[styles.rowText, on && styles.rowTextOn]}>{paydayLabel(cycle, v)}</Text>
              {on && <Icon name={{ ios: 'checkmark', android: 'check' }} size={18} color={Colors.primary} />}
            </Pressable>
          );
        })}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 18,
    marginBottom: 8,
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
  },
  rowText: {
    fontSize: 17,
    fontWeight: '500',
    color: Colors.text,
  },
  rowTextOn: {
    fontWeight: '800',
    color: Colors.primary,
  },
  pressed: {
    opacity: 0.6,
  },
});
