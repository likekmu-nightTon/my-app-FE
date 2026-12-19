import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { MonthCalendar } from '@/components/calendar/month-calendar';
import { Icon } from '@/components/icon';
import { Colors } from '@/constants/colors';
import { parseDateKey } from '@/utils/date';

type Props = {
  visible: boolean;
  /** 열 때 선택돼 있을 날짜 YYYY-MM-DD */
  value: string;
  onClose: () => void;
  /** 날짜를 누르면 바로 호출된다 (YYYY-MM-DD) */
  onSelect: (key: string) => void;
};

/** 날짜 선택 바텀시트: 제목 + X, 월 이동, 요일 줄, 날짜 그리드 */
export function DatePickerSheet({ visible, value, onClose, onSelect }: Props) {
  const toView = (key: string) => {
    const { year, month } = parseDateKey(key);
    return { year, month };
  };
  const [view, setView] = useState(() => toView(value));

  // 열릴 때마다 현재 값이 있는 달로 맞춘다
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) setView(toView(value));
  }

  const moveMonth = (delta: number) => {
    const d = new Date(view.year, view.month - 1 + delta, 1);
    setView({ year: d.getFullYear(), month: d.getMonth() + 1 });
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <Text style={styles.title}>날짜 선택</Text>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="닫기">
          <Icon name={{ ios: 'xmark', android: 'close' }} size={18} color={Colors.text} />
        </Pressable>
      </View>
      <MonthCalendar
        compact
        showLegend={false}
        year={view.year}
        month={view.month}
        selected={value}
        onSelect={onSelect}
        onPrev={() => moveMonth(-1)}
        onNext={() => moveMonth(1)}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
});
