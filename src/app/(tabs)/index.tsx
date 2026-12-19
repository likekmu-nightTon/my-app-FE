import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ProgressBar } from '@/components/progress-bar';
import { Colors } from '@/constants/colors';
import { MOCK_HOME, type ExpenseCategory } from '@/data/mock';
import { formatNumber, ratioOf, won } from '@/utils/format';

/** 사용률이 이 값 이상이면 주황 바 */
const WARNING_RATIO = 0.8;

const EXPENSE_ICONS: Record<ExpenseCategory, { ios: 'fork.knife' | 'play.rectangle' | 'tram.fill'; android: 'restaurant' | 'smart_display' | 'subway' }> = {
  food: { ios: 'fork.knife', android: 'restaurant' },
  subscription: { ios: 'play.rectangle', android: 'smart_display' },
  transport: { ios: 'tram.fill', android: 'subway' },
};

const CHEVRON = { ios: 'chevron.right', android: 'chevron_right' } as const;

// ---------------------------------------------------------------------------
// screen
// ---------------------------------------------------------------------------
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const data = MOCK_HOME;

  return (
    <View style={styles.screen}>
      {/* 고정 헤더 */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.headerTitle}>{data.month}월 소비 플랜</Text>
        <View style={styles.headerRight}>
          <Text style={styles.headerIncome}>월 수입 {won(data.monthlyIncome)}</Text>
          <Text style={styles.headerSpareLabel}>
            여유 <Text style={styles.headerSpareValue}>{won(data.spare)}</Text>
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <GoalCard goal={data.goal} />
        <SpendingCard spending={data.spending} />
        <PlanCard plan={data.plan} />
      </ScrollView>
    </View>
  );
}

// ---------------------------------------------------------------------------
// cards
// ---------------------------------------------------------------------------
function CardHeader({ title, children, onPress }: { title: string; children?: ReactNode; onPress?: () => void }) {
  return (
    <View style={styles.cardHeader}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
      <Pressable
        hitSlop={12}
        style={styles.chevron}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${title} 더보기`}>
        <Icon name={CHEVRON} size={16} color={Colors.primary} />
      </Pressable>
    </View>
  );
}

function GoalCard({ goal }: { goal: typeof MOCK_HOME.goal }) {
  // nonce: 목표 탭이 이미 열려 다른 목표를 보고 있어도 다시 맞추도록
  const openGoals = () =>
    router.navigate({ pathname: '/goals', params: { goal: goal.id, nonce: String(Date.now()) } });
  return (
    <Pressable onPress={openGoals} accessibilityRole="button" accessibilityLabel="목표 보기" style={styles.card}>
      <CardHeader title="목표" onPress={openGoals}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>절약하면 최대 {won(goal.maxSavings)}</Text>
        </View>
      </CardHeader>

      <View style={styles.goalTitleRow}>
        <Text style={styles.goalTitle}>{goal.title}</Text>
        <View style={styles.dDay}>
          <Text style={styles.dDayText}>D-{goal.daysLeft}</Text>
        </View>
      </View>

      <ProgressBar ratio={ratioOf(goal.saved, goal.target)} color={Colors.text} />

      <View style={styles.spaceBetween}>
        <Text style={styles.caption}>모은 금액 {won(goal.saved)}</Text>
        <Text style={styles.caption}>목표 {won(goal.target)}</Text>
      </View>
    </Pressable>
  );
}

function SpendingCard({ spending }: { spending: typeof MOCK_HOME.spending }) {
  const openRecord = () => router.push('/record');
  return (
    <Pressable onPress={openRecord} accessibilityRole="button" accessibilityLabel="전체 내역 보기" style={styles.card}>
      <CardHeader title="현재 지출 내역" onPress={openRecord} />

      <View style={styles.spentRow}>
        <Text style={styles.spentAmount}>{won(spending.spent)}</Text>
        <Text style={styles.caption}>계획 {won(spending.planned)}</Text>
      </View>

      <ProgressBar ratio={ratioOf(spending.spent, spending.planned)} color={Colors.primary} />

      <Text style={[styles.caption, styles.allowance]}>
        남은 {spending.remainingDays}일 동안 하루 {won(spending.dailyAllowance)}까지 쓸 수 있어요
      </Text>

      <View style={styles.recentBox}>
        {spending.recent.map((item) => (
          <View key={item.id} style={styles.recentRow}>
            <View style={styles.recentIcon}>
              <Icon name={EXPENSE_ICONS[item.category]} size={16} color={Colors.iconMuted} />
            </View>
            <Text style={styles.recentName}>{item.name}</Text>
            <Text style={styles.recentAmount}>{formatNumber(item.amount)}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

function PlanCard({ plan }: { plan: typeof MOCK_HOME.plan }) {
  const rows = plan.categories.map((c) => ({ ...c, ratio: ratioOf(c.spent, c.planned) }));

  const openPlan = () => router.push('/plan');
  return (
    <Pressable onPress={openPlan} accessibilityRole="button" accessibilityLabel="지출 계획 보기" style={styles.card}>
      <CardHeader title="이번 달 지출 계획" onPress={openPlan} />
      <Text style={[styles.caption, styles.planSubtitle]}>{plan.subtitle}</Text>

      {rows.map((row) => (
        <View key={row.id} style={styles.planRow}>
          <View style={styles.planRowTop}>
            <Text style={styles.planName}>{row.name}</Text>
            <Text style={styles.planPlanned}>
              <Text style={styles.planSpent}>{formatNumber(row.spent)}</Text> / {formatNumber(row.planned)}
            </Text>
          </View>
          <ProgressBar
            ratio={row.ratio}
            height={8}
            color={row.ratio >= WARNING_RATIO ? Colors.warningBar : Colors.primary}
          />
        </View>
      ))}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// styles (기준: iPhone 16, 393pt. 디자인 px / 2.25)
// ---------------------------------------------------------------------------
const H_PADDING = 20;
const CARD_PADDING = 20;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.surface,
  },

  // header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: H_PADDING,
    paddingBottom: 14,
    backgroundColor: Colors.surface,
  },
  headerTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  headerIncome: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  headerSpareLabel: {
    fontSize: 15,
    color: Colors.text,
  },
  headerSpareValue: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },

  // scroll
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: H_PADDING,
    paddingTop: 4,
    paddingBottom: 48, // 하단 탭바의 + 버튼에 가리지 않도록
    gap: 16,
  },

  // card
  card: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    padding: CARD_PADDING,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  chevron: {
    marginLeft: 'auto',
  },
  caption: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  spaceBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },

  // goal
  badge: {
    backgroundColor: Colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
  goalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  goalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  dDay: {
    backgroundColor: Colors.text,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  dDayText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.surface,
  },

  // spending
  spentRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  spentAmount: {
    fontSize: 30,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  allowance: {
    marginTop: 12,
  },
  recentBox: {
    marginTop: 14,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 12,
  },
  recentIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.iconCircle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentName: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
  },
  recentAmount: {
    fontSize: 15,
    color: Colors.text,
  },

  // plan
  planSubtitle: {
    marginTop: -4,
    marginBottom: 6,
  },
  planRow: {
    marginTop: 12,
    gap: 8,
  },
  planRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 8,
  },
  planName: {
    flexShrink: 1,
    fontSize: 15,
    color: Colors.text,
  },
  planPlanned: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  planSpent: {
    fontWeight: '700',
    color: Colors.text,
  },
});
