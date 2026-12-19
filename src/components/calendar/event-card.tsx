import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import type { CalendarEvent } from '@/data/calendar-mock';
import { parseDateKey, weekdayOf } from '@/utils/date';
import { won } from '@/utils/format';

type Props = {
  event: CalendarEvent;
  categoryName: string;
  /** 지난 일정은 금액을 회색으로 표시한다. */
  past?: boolean;
  /** 제목을 누르면 수정, 금액을 누르면 예상 지출 입력(다가오는 일정) 또는 정산 */
  onEdit: () => void;
  onPressAmount: () => void;
  /** 금액 버튼 접근성 이름. 기본 '정산' */
  amountAction?: string;
};

/** 일정 카드: 날짜 | 제목 + 시간 · 카테고리 | 금액 버튼 */
export function EventCard({ event, categoryName, past, onEdit, onPressAmount, amountAction = '정산' }: Props) {
  const { day } = parseDateKey(event.date);
  const filled = event.amount != null;

  return (
    <View style={styles.card}>
      <View style={styles.dateCol}>
        <Text style={styles.dateNum}>{day}</Text>
        <Text style={styles.dateWeek}>{weekdayOf(event.date)}</Text>
      </View>

      <Pressable
        style={styles.body}
        onPress={onEdit}
        accessibilityRole="button"
        accessibilityLabel={event.title + ' 수정 · 삭제'}>
        <Text style={styles.title} numberOfLines={1}>
          {event.title}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {event.time ? (
            <>
              {event.time} · {event.justAdded ? <Text style={styles.justAdded}>방금 추가됨</Text> : categoryName}
            </>
          ) : (
            // 시간 없는 일정: 시간 자리를 비우고 카테고리
            <>
              {categoryName}
              {event.justAdded && (
                <>
                  {' · '}
                  <Text style={styles.justAdded}>방금 추가됨</Text>
                </>
              )}
            </>
          )}
        </Text>
      </Pressable>

      {past ? (
        <Text onPress={onPressAmount} accessibilityRole="button" accessibilityLabel={amountAction} style={styles.pastAmount}>
          {filled ? won(event.amount!) : '-'}
        </Text>
      ) : (
        <Pressable
          onPress={onPressAmount}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={categoryName + ' ' + (filled ? won(event.amount!) : '금액 미입력') + ' ' + amountAction}
          style={({ pressed }) => [
            styles.pill,
            filled ? styles.pillFilled : styles.pillNeeded,
            pressed && styles.pressed,
          ]}>
          <Text style={[styles.pillText, { color: filled ? Colors.primary : Colors.danger }]}>
            {filled ? won(event.amount!) : '금액 입력'}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 80,
    paddingLeft: 18,
    paddingRight: 16,
    paddingVertical: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    backgroundColor: Colors.surface,
  },
  dateCol: {
    width: 28,
    alignItems: 'center',
  },
  dateNum: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  dateWeek: {
    marginTop: 2,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  body: {
    flex: 1,
    marginLeft: 22,
    marginRight: 10,
    gap: 6,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  sub: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  justAdded: {
    color: Colors.primary,
  },
  pill: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillNeeded: {
    backgroundColor: Colors.dangerSoft,
  },
  pillFilled: {
    backgroundColor: Colors.primarySoft,
  },
  pillText: {
    fontSize: 16,
    fontWeight: '700',
  },
  pastAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  pressed: {
    opacity: 0.7,
  },
});
