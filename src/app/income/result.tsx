import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { BottomBar, goHome, PrimaryButton, SCREEN_PADDING, ScreenHeader, SegmentBar } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MonthView, Action, Page } from '@/components/month-ui';
import type { Snapshot } from '@/data/month-store';
import { goalSummary } from '@/data/goal-store';
import { formatDotDate, dDay } from '@/utils/date';
import { incomeLabels, goalProgress, type IncomeResultParams } from '@/data/income-mock';
import { formatNumber, won } from '@/utils/format';

export default function IncomeResultScreen() {
  return <MonthView>{(snapshot) => <Result snapshot={snapshot} />}</MonthView>;
}
function Result({ snapshot }: { snapshot: Snapshot }) {
  const route = useLocalSearchParams<IncomeResultParams>();
  const item = snapshot.finance.incomes.find((i) => i.incomeId === Number(route.id));
  if (!item || route.month !== snapshot.month || Number(route.version) !== snapshot.home.version)
    return <Page title="수입"><Action label="최신 내역 확인" onPress={goHome} /></Page>;
  const { amount } = item;
  const params = { name: item.name, category: incomeLabels[item.category], date: formatDotDate(item.date) };
  const linked = snapshot.finance.goals.find((g) => g.goalId === item.goalId);
  const goal = linked ? { ...goalSummary(linked), saved: linked.savedAmount - amount } : null;
  const progress = goal ? goalProgress(goal, amount) : null;
  const income = snapshot.ledger.incomeTotal - amount;
  const after = snapshot.home.summary!.available;
  const spare = after - (item.goalId ? 0 : amount);
  const changes = [
    { label: '이번 달 총수입', before: income, after: income + amount, blue: false },
    { label: '이번 달 여유 금액', before: spare, after, blue: true },
  ];

  return (
    <View style={styles.screen}>
      <ScreenHeader title="추가 수입 반영 결과" />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.banner}>
          <Icon name={{ ios: 'checkmark', android: 'check' }} size={18} color={Colors.primary} />
          <Text style={styles.bannerText}>
            추가 수입 {won(amount)}을 기록{goal ? '하고 목표에 반영했어요' : '했어요'}
          </Text>
        </View>

        <View style={styles.grayCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>기록된 수입</Text>
            {params.category ? (
              <View style={styles.pill}>
                <Text style={styles.pillText}>{params.category}</Text>
              </View>
            ) : null}
          </View>
          <View style={[styles.whiteBox, styles.recordBox]}>
            <View style={styles.recordText}>
              <Text style={styles.recordName} numberOfLines={2}>
                {params.name}
              </Text>
              <Text style={styles.recordDate}>{params.date}</Text>
            </View>
            <Text style={styles.recordAmount}>+{won(amount)}</Text>
          </View>
        </View>

        <View style={styles.grayCard}>
          <Text style={styles.cardTitle}>이번 달 예산 변화</Text>
          <View style={styles.whiteBox}>
            {changes.map((c) => (
              <View key={c.label} style={styles.changeRow}>
                <Text style={styles.changeLabel}>{c.label}</Text>
                <View style={styles.changeValues}>
                  <Text style={styles.before}>{formatNumber(c.before)}</Text>
                  <Text style={[styles.arrow, c.blue && styles.blue]}>→</Text>
                  <Text style={[styles.after, c.blue && styles.blue]}>{won(c.after)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {goal && progress && (
          <View style={styles.darkCard}>
            <View style={styles.darkHeader}>
              <Text style={styles.darkTitle} numberOfLines={1}>
                {goal.title}
                {goal.daysLeft != null ? ` · ${dDay(goal.daysLeft)}` : ''}
              </Text>
              <Text style={styles.darkMuted}>목표 {won(goal.target)}</Text>
            </View>
            <SegmentBar
              total={goal.target}
              trackColor={Colors.segmentUsed}
              segments={[
                { value: goal.saved, color: Colors.surface },
                // 합이 목표를 넘으면 남은 칸까지만 → 꽉 찬 막대
                { value: Math.min(amount, Math.max(0, goal.target - goal.saved)), color: Colors.primary },
              ]}
            />
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: Colors.surface }]} />
                <Text style={styles.darkMuted}>모은 돈 {formatNumber(goal.saved)}</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: Colors.primary }]} />
                <Text style={styles.darkMuted}>추가 반영 +{formatNumber(amount)}</Text>
              </View>
            </View>
            <Text style={styles.darkMessage}>
              {progress.reached ? (
                '목표 금액을 모두 모았어요!'
              ) : (
                <>
                  달성률이 {progress.before}% → <Text style={styles.bold}>{progress.after}%</Text>로 올랐어요. 목표까지{' '}
                  {won(progress.remaining)} 남았어요.
                </>
              )}
            </Text>
          </View>
        )}
      </ScrollView>

      <BottomBar>
        <PrimaryButton label="홈으로" onPress={goHome} />
      </BottomBar>
    </View>
  );
}

// 확정된 계획 화면(spending/confirmed.tsx)과 같은 값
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
    paddingTop: 8,
    paddingBottom: 24,
    gap: 16,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.infoSoft,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bannerText: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  grayCard: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: 20,
    gap: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  pill: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  whiteBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  recordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    gap: 12,
  },
  recordText: {
    flex: 1,
    gap: 4,
  },
  recordName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  recordDate: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  recordAmount: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.primary,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  changeLabel: {
    flexShrink: 1,
    fontSize: 15,
    color: Colors.textSecondary,
  },
  changeValues: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  before: {
    fontSize: 14,
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  arrow: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  after: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  blue: {
    color: Colors.primary,
  },
  darkCard: {
    backgroundColor: Colors.dark,
    borderRadius: 24,
    padding: 20,
    gap: 16,
  },
  darkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  darkTitle: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: '800',
    color: Colors.surface,
  },
  darkMuted: {
    fontSize: 14,
    color: Colors.darkMuted,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 16,
    rowGap: 6,
    marginTop: -4,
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
  darkMessage: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.surface,
  },
  bold: {
    fontWeight: '800',
  },
});
