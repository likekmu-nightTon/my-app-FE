import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SCREEN_PADDING, ScreenHeader, SegmentBar } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MissingReview, useScheduleReview } from '@/components/schedule/review';
import { Notice } from '@/components/month-ui';
import { categories } from '@/types/api';
import { labels } from '@/utils/category';
import { dDay } from '@/utils/date';
import { formatNumber, won } from '@/utils/format';
const BOTTOM_BAR_HEIGHT = 80;

export default function ChangedPlanScreen() {
  const insets = useSafeAreaInsets();
  const { review, confirm, disabled, error } = useScheduleReview();
  const option = review?.preview.options.find((o) => o.code === review.code);
  if (!review || !option || review.change.action === 'DELETE' || !review.base.home.plan) return <MissingReview />;
  const { change, base } = review;
  const { goal: target, budget } = review.base.home.plan;
  const changes = categories
    .filter((k) => option.budgetDelta[k])
    .map((k) => ({ label: labels[k], before: budget[k] ?? 0, after: (budget[k] ?? 0) + (option.budgetDelta[k] ?? 0) }));
  const saving = (target?.monthlySaving ?? 0) + option.savingDelta;
  if (option.savingDelta) changes.push({ label: '월 저축', before: target?.monthlySaving ?? 0, after: saving });
  const amount = (change.expectedAmount ?? 0) + option.expectedDelta;
  const old = change.action === 'UPDATE' ? base.events.find((e) => e.eventId === change.eventId) : null;
  changes.push({ label: change.title, before: old?.expectedAmount ?? 0, after: amount });
  const events = [
    { id: 'new', title: change.title, date: change.date, amount },
    ...base.events
      .filter((e) => e.eventId !== old?.eventId)
      .map((e) => ({ ...e, id: String(e.eventId), amount: e.actualAmount ?? e.expectedAmount })),
  ];
  const goal = {
    name: target?.name ?? '목표 미설정',
    target: target?.targetAmount ?? 0,
    saved: target?.savedAmount ?? 0,
  };
  const tripBudget = goal.saved + saving;
  const toGoal = Math.max(0, goal.target - tripBudget);
  const data = {
    changes,
    actionTip: option.label,
    monthlySpare: option.availableAfter,
    monthlySpareNote:
      option.projectedRateAfter === null ? '저축 목표가 없어요.' : '예상 달성률 ' + option.projectedRateAfter + '%',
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
                  <Text style={styles.eventAmount}>{e.amount === null ? '미입력' : won(e.amount)}</Text>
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
              {goal.name} {target && base.home.summary?.daysLeft != null ? dDay(base.home.summary.daysLeft) : ''}
            </Text>
            <Text style={styles.goalTarget}>목표 {won(goal.target)}</Text>
          </View>
          <SegmentBar
            total={goal.target}
            trackColor={Colors.darkSegmentGray}
            segments={[
              { value: goal.saved, color: Colors.surface },
              { value: saving, color: Colors.primary },
            ]}
          />
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: Colors.surface }]} />
              <Text style={styles.legendText}>모은 돈 {formatNumber(goal.saved)}</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: Colors.primary }]} />
              <Text style={styles.legendText}>이번 달 저축 {formatNumber(saving)}</Text>
            </View>
          </View>
          <Text style={styles.goalText}>
            계획대로 지키면 저축액이 <Text style={styles.goalBold}>{won(tripBudget)}</Text>이 돼요. 목표까지{' '}
            {won(toGoal)} 남았어요.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <Notice text={error} />
        <PrimaryButton disabled={disabled} label="이 계획으로 확정" onPress={confirm} />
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
