import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import {
  BottomBar,
  goHome,
  PrimaryButton,
  SCREEN_PADDING,
  SecondaryButton,
  SegmentBar,
  StatRow,
} from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MOCK_HOME, MOCK_SAVINGS } from '@/data/mock';
import { MOCK_OVER_BUDGET, type CutPlanParams, type SpendingParams } from '@/data/spending-mock';
import { formatNumber, won } from '@/utils/format';

const data = MOCK_OVER_BUDGET;

export default function OverBudgetScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<SpendingParams>();
  const amount = Number(params.amount || 0);

  const category = MOCK_HOME.plan.categories.find((c) => c.key === params.category) ?? MOCK_HOME.plan.categories[0];
  const planned = category.planned;
  const actual = category.spent + amount;
  const over = Math.max(0, actual - planned);

  const spare = MOCK_HOME.spare;
  const travelBudget = MOCK_SAVINGS.summary.travelBudget;

  const showCutPlan = () => {
    const next: CutPlanParams = { ...params, over: String(over) };
    router.push({ pathname: '/spending/cut-plan', params: next });
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={goHome} hitSlop={12} accessibilityRole="button" accessibilityLabel="닫기">
          <Icon name={{ ios: 'xmark', android: 'close' }} size={20} color={Colors.text} />
        </Pressable>
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroCircle}>
            <Icon
              name={{ ios: 'exclamationmark.triangle.fill', android: 'warning' }}
              size={28}
              color={Colors.danger}
            />
          </View>
          <Text style={styles.heroTitle}>
            {category.shortName} 예산을{'\n'}
            <Text style={styles.danger}>{won(over)}</Text> 넘었어요
          </Text>
          <Text style={styles.heroSubtitle}>
            방금 입력: {params.name} {won(amount)}
          </Text>
        </View>

        <View style={styles.grayCard}>
          <StatRow label={`${category.shortName} 계획`}>
            <Text style={styles.value}>{won(planned)}</Text>
          </StatRow>
          <StatRow label="실제 지출">
            <Text style={[styles.value, styles.danger]}>{won(actual)}</Text>
          </StatRow>
          <View style={styles.barWrap}>
            <SegmentBar
              total={Math.max(actual, planned)}
              segments={[
                { value: Math.min(actual, planned), color: Colors.segmentUsed },
                { value: over, color: Colors.warningBar },
              ]}
            />
          </View>
          <StatRow label={`남은 기간 ${data.remainingDays}일`}>
            <Text style={styles.overText}>초과 {formatNumber(over)}</Text>
          </StatRow>
        </View>

        <View style={styles.outlineCard}>
          <Text style={styles.cardTitle}>이대로라면</Text>
          <StatRow label="이번 달 여유 금액">
            <Text style={styles.changeText}>
              {formatNumber(spare)} → <Text style={styles.bold}>{won(spare - over)}</Text>
            </Text>
          </StatRow>
          <StatRow label={`${MOCK_HOME.goal.title} 예산`}>
            <Text style={styles.changeText}>
              {formatNumber(travelBudget)} → <Text style={styles.bold}>{won(travelBudget - over)}</Text>
            </Text>
          </StatRow>
          <Text style={styles.tip}>
            지금 패턴이면 월말 {category.shortName}가 약 {won(data.projectedMonthEnd)}까지 늘어날 수 있어요
          </Text>
        </View>
      </ScrollView>

      <BottomBar>
        <PrimaryButton label="절감 방안 보기" onPress={showCutPlan} />
        <SecondaryButton label="나중에 할게요" onPress={goHome} />
      </BottomBar>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: SCREEN_PADDING + 6,
    paddingBottom: 12,
  },
  content: {
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 24,
  },
  hero: {
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 22,
  },
  heroCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: Colors.dangerCircle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  heroSubtitle: {
    marginTop: 4,
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  danger: {
    color: Colors.danger,
  },
  grayCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  value: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  barWrap: {
    marginTop: 2,
  },
  overText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.danger,
  },
  outlineCard: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    borderRadius: 20,
    padding: 20,
    gap: 14,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  changeText: {
    fontSize: 16,
    color: Colors.text,
  },
  bold: {
    fontWeight: '800',
  },
  tip: {
    fontSize: 15,
    lineHeight: 21,
    color: Colors.textSecondary,
  },
});
