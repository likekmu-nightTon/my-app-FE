import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ProgressBar } from '@/components/progress-bar';
import { Colors } from '@/constants/colors';
import { MonthView } from '@/components/month-ui';
import { type Snapshot, loadMonth } from '@/data/month-store';
import { homeData } from '@/data/month-views';
import { dDay } from '@/utils/date';
import { formatNumber, ratioOf, won } from '@/utils/format';
type HomeData = ReturnType<typeof homeData>;

/** 사용률이 이 값 이상이면 주황 바 */
const WARNING_RATIO = 0.8;

const EXPENSE_ICONS = {
  FOOD: { ios: 'fork.knife', android: 'restaurant' },
  SUBSCRIPTION: { ios: 'play.rectangle', android: 'smart_display' },
  TRANSIT: { ios: 'tram.fill', android: 'subway' },
  SHOPPING: { ios: 'bag', android: 'shopping_bag' },
  DAILY: { ios: 'cart', android: 'shopping_cart' },
  HOBBY: { ios: 'figure.run', android: 'fitness_center' },
  EVENT: { ios: 'calendar', android: 'calendar_month' },
  SOCIAL: { ios: 'person.2', android: 'group' },
  CAFE: { ios: 'cup.and.saucer', android: 'local_cafe' },
} as const;

const CHEVRON = { ios: 'chevron.right', android: 'chevron_right' } as const;

// ---------------------------------------------------------------------------
// screen
// ---------------------------------------------------------------------------
export default function HomeScreen() {
  return (
    <MonthView tab allowEmpty>
      {(snapshot) => <Home snapshot={snapshot} />}
    </MonthView>
  );
}

function Home({ snapshot }: { snapshot: Snapshot }) {
  const insets = useSafeAreaInsets();
  const data = homeData(snapshot);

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
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void loadMonth()} />}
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
function CardHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={styles.cardHeader}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
      <View style={styles.chevron}>
        <Icon name={CHEVRON} size={16} color={Colors.primary} />
      </View>
    </View>
  );
}

function GoalCard({ goal }: { goal: HomeData['goal'] }) {
  const openGoals = () =>
    goal.target ? router.navigate({ pathname: '/goals', params: { goal: goal.id, nonce: String(Date.now()) } }) : router.push({ pathname: '/plan', params: { edit: 'goal' } });
  return (
    <Pressable onPress={openGoals} accessibilityRole="button" accessibilityLabel="목표 보기" style={styles.card}>
      <CardHeader title="목표">
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {goal.target ? '현재 ' + goal.current + '% · 예상 ' + goal.projected + '%' : '목표 설정'}
          </Text>
        </View>
      </CardHeader>

      <View style={styles.goalTitleRow}>
        <Text style={styles.goalTitle}>{goal.title}</Text>
        <View style={styles.dDay}>
          <Text style={styles.dDayText}>{goal.target ? (goal.daysLeft === null ? '기한 없음' : dDay(goal.daysLeft)) : '미설정'}</Text>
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

function SpendingCard({ spending }: { spending: HomeData['spending'] }) {
  const openRecord = () => router.push('/record');
  return (
    <Pressable onPress={openRecord} accessibilityRole="button" accessibilityLabel="전체 내역 보기" style={styles.card}>
      <CardHeader title="현재 지출 내역" />

      <View style={styles.spentRow}>
        <Text style={styles.spentAmount}>{won(spending.spent)}</Text>
        <Text style={styles.caption}>계획 {won(spending.planned)}</Text>
      </View>

      <ProgressBar ratio={ratioOf(spending.spent, spending.planned)} color={Colors.primary} />

      <Text style={[styles.caption, styles.allowance]}>{spending.caption}</Text>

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

function PlanCard({ plan }: { plan: HomeData['plan'] }) {
  const rows = plan.categories.map((c) => ({ ...c, ratio: c.planned ? ratioOf(c.spent, c.planned) : c.spent ? 1 : 0 }));

  const openPlan = () => router.push('/plan');
  return (
    <Pressable onPress={openPlan} accessibilityRole="button" accessibilityLabel="지출 계획 보기" style={styles.card}>
      <CardHeader title="이번 달 지출 계획" />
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
