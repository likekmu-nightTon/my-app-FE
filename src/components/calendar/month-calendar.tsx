import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Colors } from '@/constants/colors';
import { dateKey, monthInfo, WEEKDAYS } from '@/utils/date';

export type DotTone = 'filled' | 'needed' | 'past';

const DOT_COLOR: Record<DotTone, string> = {
  filled: Colors.primary,
  needed: Colors.warningBar,
  past: Colors.pastDot,
};

type Props = {
  year: number;
  month: number;
  /** 선택된 날짜 YYYY-MM-DD */
  selected: string;
  /** 날짜별 점 색 */
  dots?: Record<string, DotTone>;
  onSelect: (key: string) => void;
  onPrev: () => void;
  onNext: () => void;
  /** 아래 점 범례 표시 (기본 true) */
  showLegend?: boolean;
  /** 작은 크기 (날짜 선택 시트용) */
  compact?: boolean;
  /** YYYY-MM-DD. 이 날짜 이전은 흐리게 표시하고 누를 수 없다. 이전 달 이동도 막는다 */
  minDate?: string;
};

const CELL_HEIGHT = 54;
const CIRCLE = 40;
const SMALL_CELL_HEIGHT = 44;
const SMALL_CIRCLE = 36;

/** 월 이동 + 요일 줄 + 7열 날짜 그리드 + 범례 */
export function MonthCalendar({
  year,
  month,
  selected,
  dots = {},
  onSelect,
  onPrev,
  onNext,
  showLegend = true,
  compact = false,
  minDate,
}: Props) {
  // 이번 달 1일이 minDate 이하이면 이전 달 전체가 선택 불가
  const prevDisabled = minDate != null && dateKey(year, month, 1) <= minDate;
  const { firstWeekday, days } = monthInfo(year, month);
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  return (
    <View>
      <View style={styles.monthRow}>
        <Pressable
          onPress={onPrev}
          disabled={prevDisabled}
          hitSlop={12}
          style={[styles.arrow, prevDisabled && styles.arrowDisabled]}
          accessibilityRole="button"
          accessibilityState={{ disabled: prevDisabled }}
          accessibilityLabel="이전 달">
          <Icon name={{ ios: 'chevron.left', android: 'chevron_left' }} size={18} color={Colors.text} />
        </Pressable>
        <Text style={[styles.monthTitle, compact && small.monthTitle]}>
          {year}년 {month}월
        </Text>
        <Pressable
          onPress={onNext}
          hitSlop={12}
          style={styles.arrow}
          accessibilityRole="button"
          accessibilityLabel="다음 달">
          <Icon name={{ ios: 'chevron.right', android: 'chevron_right' }} size={18} color={Colors.text} />
        </Pressable>
      </View>

      <View style={styles.row}>
        {WEEKDAYS.map((w, i) => (
          <Text key={w} style={[styles.weekday, compact && small.weekday, i === 0 && styles.sunday]}>
            {w}
          </Text>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={styles.row}>
          {week.map((day, di) => {
            if (day == null) return <View key={di} style={[styles.cell, compact && small.cell]} />;
            const key = dateKey(year, month, day);
            const isSelected = key === selected;
            const disabled = minDate != null && key < minDate;
            const dot = dots[key];
            return (
              <Pressable
                key={di}
                style={[styles.cell, compact && small.cell]}
                onPress={() => onSelect(key)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected, disabled }}
                accessibilityLabel={`${month}월 ${day}일`}>
                <View style={[styles.circle, compact && small.circle, isSelected && styles.circleOn]}>
                  <Text
                    style={[
                      styles.day,
                      compact && small.day,
                      di === 0 && styles.sunday,
                      disabled && styles.dayDisabled,
                      isSelected && styles.dayOn,
                    ]}>
                    {day}
                  </Text>
                </View>
                {dot && (
                  <View
                    style={[
                      styles.dot,
                      isSelected ? styles.dotBelowCircle : styles.dotBelowNumber,
                      { backgroundColor: DOT_COLOR[dot] },
                    ]}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      ))}

      {showLegend && (
        <View style={styles.legend}>
          <LegendItem tone="filled" label="예정" />
          <LegendItem tone="needed" label="정산 필요" />
          <LegendItem tone="past" label="정산 완료" />
        </View>
      )}
    </View>
  );
}

function LegendItem({ tone, label }: { tone: DotTone; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: DOT_COLOR[tone] }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    height: 40,
  },
  arrow: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowDisabled: {
    opacity: 0.25,
  },
  monthTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  row: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    color: Colors.textSecondary,
    marginTop: 18,
    marginBottom: 14,
  },
  sunday: {
    color: Colors.danger,
  },
  cell: {
    flex: 1,
    height: CELL_HEIGHT,
    alignItems: 'center',
  },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleOn: {
    backgroundColor: Colors.dark,
  },
  day: {
    fontSize: 18,
    color: Colors.text,
  },
  dayDisabled: {
    color: Colors.pastDot,
  },
  dayOn: {
    color: Colors.surface,
    fontWeight: '700',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  // 선택 안 됨: 숫자 바로 아래 / 선택됨: 검정 원 아래
  dotBelowNumber: {
    marginTop: -7,
  },
  dotBelowCircle: {
    marginTop: 3,
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  legendText: {
    fontSize: 15,
    color: Colors.iconMuted,
  },
});

/** compact: 날짜 선택 시트용 작은 크기 */
const small = StyleSheet.create({
  monthTitle: {
    fontSize: 17,
  },
  weekday: {
    fontSize: 13,
    marginTop: 10,
    marginBottom: 8,
  },
  cell: {
    height: SMALL_CELL_HEIGHT,
    justifyContent: 'center',
  },
  circle: {
    width: SMALL_CIRCLE,
    height: SMALL_CIRCLE,
    borderRadius: SMALL_CIRCLE / 2,
  },
  day: {
    fontSize: 16,
  },
});
