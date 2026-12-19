// TODO: 선택한 방안과 백엔드 응답에 따라 바뀐 부분 표시
// 지금은 선택한 방안과 상관없이 "식비에서 25,000원 옮기기" 결과로 고정 표시한다.
import { useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { goHome, PrimaryButton, SCREEN_PADDING, ScreenHeader, SegmentBar } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MOCK_CHANGED_PLAN, toShortDate, type ChangedPlanParams } from '@/data/schedule-mock';
import { formatNumber, won } from '@/utils/format';

/** 하단 고정 버튼 영역 높이(버튼 56 + 위 여백 12 + 아래 여백 12) */
const BOTTOM_BAR_HEIGHT = 80;

export default function ChangedPlanScreen() {
  const params = useLocalSearchParams<ChangedPlanParams>();
  const insets = useSafeAreaInsets();
  // TODO: 백엔드 응답으로 교체
  const data = MOCK_CHANGED_PLAN;
  const { goal } = data;

  const thisEventAmount = Number(params.amount);
  const events = [
    {
      id: 'this',
      date: toShortDate(params.date ?? ''),
      title: params.name ?? '',
      amount: Number.isFinite(thisEventAmount) && params.amount ? thisEventAmount : null,
    },
    ...data.otherEvents,
  ];

  const tripBudget = goal.saved + data.monthlySpare;
  const toGoal = Math.max(0, goal.target - tripBudget);

  const confirm = () => {
    console.log('[schedule] confirm plan', params);
    Alert.alert('계획을 확정했어요', undefined, [{ text: '확인', onPress: goHome }]);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="변경된 계획" />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: BOTTOM_BAR_HEIGHT + insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}>
        {/* 바뀐 부분 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>바뀐 부분</Text>
          <View style={styles.whiteBox}>
            {data.changes.map((c) => {
              const diff = c.after - c.before;
              return (
                <View key={c.label} style={styles.changeRow}>
                  <Text style={styles.changeLabel}>{c.label}</Text>
                  <Text style={styles.changeValues} numberOfLines={1}>
                    <Text style={styles.before}>{formatNumber(c.before)}</Text>
                    <Text style={styles.arrow}> → </Text>
                    <Text style={styles.after}>{formatNumber(c.after)}</Text>
                    <Text style={[styles.diff, { color: diff >= 0 ? Colors.primary : Colors.danger }]}>
                      {' '}
                      {diff >= 0 ? '+' : ''}
                      {formatNumber(diff)}
                    </Text>
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.note}>{data.actionTip}</Text>
        </View>

        {/* 이번 달 일정 예산 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>이번 달 일정 예산</Text>
          <View style={styles.eventList}>
            {events.map((e) => (
              <View key={e.id} style={styles.eventRow}>
                <Text style={styles.eventName} numberOfLines={1}>
                  {[e.date, e.title].filter(Boolean).join(' ')}
                </Text>
                {e.amount != null ? (
                  <Text style={styles.eventAmount}>{won(e.amount)}</Text>
                ) : (
                  <Text style={styles.eventEmpty}>미입력</Text>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* 이번 달 여유 금액 */}
        <View style={styles.card}>
          <View style={styles.spareRow}>
            <Text style={styles.spareTitle}>이번 달 여유 금액</Text>
            <Text style={styles.spareValue}>{won(data.monthlySpare)}</Text>
          </View>
          <Text style={styles.note}>{data.monthlySpareNote}</Text>
        </View>

        {/* 목표 */}
        <View style={styles.darkCard}>
          <View style={styles.goalHeader}>
            <Text style={styles.goalTitle}>
              {goal.name}까지 D-{goal.dDay}
            </Text>
            <Text style={styles.goalTarget}>목표 {won(goal.target)}</Text>
          </View>
          <SegmentBar
            total={goal.target}
            trackColor={Colors.darkSegmentGray}
            segments={[
              { value: goal.saved, color: Colors.surface },
              { value: data.monthlySpare, color: Colors.primary },
            ]}
          />
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: Colors.surface }]} />
              <Text style={styles.legendText}>모은 돈 {formatNumber(goal.saved)}</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: Colors.primary }]} />
              <Text style={styles.legendText}>이번 달 여유 {formatNumber(data.monthlySpare)}</Text>
            </View>
          </View>
          <Text style={styles.goalText}>
            계획대로 지키면 여행 예산이 <Text style={styles.goalBold}>{won(tripBudget)}</Text>이 돼요. 목표까지{' '}
            {won(toGoal)} 남았어요.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <PrimaryButton label="이 계획으로 확정" onPress={confirm} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SCREEN_PADDING,
    paddingTop: 12,
    gap: 16,
  },

  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  note: {
    fontSize: 15,
    color: Colors.textSecondary,
  },

  whiteBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 16,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  changeLabel: {
    fontSize: 16,
    color: Colors.text,
  },
  changeValues: {
    flexShrink: 1,
    textAlign: 'right',
  },
  before: {
    fontSize: 14,
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  arrow: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  after: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  diff: {
    fontSize: 14,
    fontWeight: '700',
  },

  eventList: {
    gap: 16,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  eventName: {
    flexShrink: 1,
    fontSize: 16,
    color: Colors.text,
  },
  eventAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  eventEmpty: {
    fontSize: 16,
    color: Colors.textSecondary,
  },

  spareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  spareTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  spareValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primary,
  },

  darkCard: {
    backgroundColor: Colors.dark,
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.surface,
  },
  goalTarget: {
    fontSize: 15,
    color: Colors.darkMuted,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 18,
    rowGap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 14,
    color: Colors.darkMuted,
  },
  goalText: {
    fontSize: 16,
    lineHeight: 23,
    color: Colors.surface,
  },
  goalBold: {
    fontWeight: '800',
  },

  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SCREEN_PADDING,
    paddingTop: 12,
    backgroundColor: Colors.surface,
  },
});
