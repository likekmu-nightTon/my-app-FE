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
import { MonthView, Page, Action } from '@/components/month-ui';
import type { Snapshot } from '@/data/month-store';
import { fundingOptions } from '@/data/adjustments';
import { remainingDays } from '@/data/month-views';
import { labels } from '@/utils/category';
import { formatNumber, won } from '@/utils/format';

export default function OverBudgetScreen() {
  return <MonthView>{(snapshot) => <Warning snapshot={snapshot} />}</MonthView>;
}
function Warning({ snapshot }: { snapshot: Snapshot }) {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category: string }>();
  const w = snapshot.home.warnings.find((x) => x.category === params.category);
  if (!w)
    return (
      <Page title="지출">
        <Action label="현재 예산 확인하기" onPress={goHome} />
      </Page>
    );
  const { budget: planned, spent: actual, excess: over, available: spare } = w;
  const reserved = snapshot.home.categories.find((c) => c.category === w.category)?.reserved ?? 0;
  const options = fundingOptions(snapshot, w);
  const data = { remainingDays: remainingDays(snapshot.month) };
  const category = { shortName: labels[w.category] };
  const showCutPlan = () =>
    options.length
      ? router.push({ pathname: '/spending/cut-plan', params: { category: w.category } })
      : router.push('/plan');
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
            <Icon name={{ ios: 'exclamationmark.triangle.fill', android: 'warning' }} size={28} color={Colors.danger} />
          </View>
          <Text style={styles.heroTitle}>
            {category.shortName} 예산을{'\n'}
            <Text style={styles.danger}>{won(over)}</Text> 넘었어요
          </Text>
          <Text style={styles.heroSubtitle}>지출을 저장했어요</Text>
        </View>

        <View style={styles.grayCard}>
          <StatRow label={`${category.shortName} 계획`}>
            <Text style={styles.value}>{won(planned)}</Text>
          </StatRow>
          <StatRow label={reserved ? '실제 지출 · 일정 예약' : '실제 지출'}>
            <Text style={[styles.value, styles.danger]}>{won(actual + reserved)}</Text>
          </StatRow>
          <View style={styles.barWrap}>
            <SegmentBar
              total={Math.max(actual + reserved, planned)}
              segments={[
                { value: Math.min(actual + reserved, planned), color: Colors.segmentUsed },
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
              <Text style={styles.bold}>{won(spare)}</Text>
            </Text>
          </StatRow>
          <StatRow label="예상 저축 달성률">
            <Text style={styles.bold}>
              {snapshot.home.summary?.projectedRate == null ? '목표 미설정' : snapshot.home.summary.projectedRate + '%'}
            </Text>
          </StatRow>
          <Text style={styles.tip}>예산을 조정하지 않아도 지출 내역은 유지돼요.</Text>
        </View>
      </ScrollView>

      <BottomBar>
        <PrimaryButton label={options.length ? '절감 방안 보기' : '계획 직접 수정'} onPress={showCutPlan} />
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
