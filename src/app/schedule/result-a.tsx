import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  BottomBar,
  PrimaryButton,
  ResultHero,
  SCREEN_PADDING,
  ScreenHeader,
  SecondaryButton,
  SegmentBar,
  StatRow,
} from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MissingReview, useScheduleReview } from '@/components/schedule/review';
import { Notice } from '@/components/month-ui';
import { formatNumber, won } from '@/utils/format';

export default function ResultAScreen() {
  const { review, confirm: register, disabled, error } = useScheduleReview();
  if (!review) return <MissingReview />;
  const { change, base, preview } = review;
  const old = change.action === 'CREATE' ? undefined : base.events.find((e) => e.eventId === change.eventId);
  const remove = change.action === 'DELETE';
  const expectedSpend = remove ? 0 : (old?.actualAmount ?? change.expectedAmount ?? 0);
  const subtitle = remove ? (old?.title ?? '') : change.title + ' · ' + change.date + ' · ' + review.category;
  const before = preview.availableBefore ?? base.home.summary?.available ?? 0;
  const after = preview.availableBeforeAdjustment;
  const impact = preview.categoryImpact;
  const unestimated = preview.status === 'UNESTIMATED';
  const used = (base.home.summary?.actualSpent ?? 0) - (old?.actualAmount ?? 0);
  const data = {
    title: remove
      ? '이 일정을 삭제할까요?'
      : old?.status === 'SETTLED'
        ? '정산액은 유지돼요'
        : unestimated ? '예상 금액은 나중에 입력할 수 있어요' : '예산 안에서 쓸 수 있어요',
    expectedSpend,
    categoryRemaining: impact?.remainingBefore ?? before,
    bar: { used, total: used + expectedSpend + Math.max(0, after), thisEvent: expectedSpend, left: Math.max(0, after) },
    afterRegister: {
      categoryLabel: impact ? review.category + ' 예산 잔액' : '일정 반영액',
      before: impact?.remainingBefore ?? old?.actualAmount ?? old?.expectedAmount ?? 0,
      after: impact?.remainingAfter ?? expectedSpend,
      monthlySpare: after,
      tip: remove
        ? '연결된 정산도 삭제돼요. 이미 조정한 예산과 저축 계획은 유지돼요.'
        : '확정하면 캘린더와 월 계획에 반영돼요.',
    },
  };
  const legend = [
    { color: Colors.segmentUsed, label: `이미 사용 ${formatNumber(data.bar.used)}` },
    { color: Colors.primary, label: `이번 일정 ${formatNumber(data.bar.thisEvent)}` },
    { color: Colors.track, label: `남음 ${formatNumber(data.bar.left)}` },
  ];

  return (
    <View style={styles.screen}>
      <ScreenHeader />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResultHero tone="ok" title={data.title} subtitle={subtitle} />

        <View style={styles.grayCard}>
          <StatRow label="예상 지출">
            <Text style={styles.bigValue}>{unestimated ? '미입력' : won(data.expectedSpend)}</Text>
          </StatRow>
          <StatRow label={impact ? review.category + ' 남은 예산' : '현재 여유 금액'}>
            <Text style={styles.value}>{won(data.categoryRemaining)}</Text>
          </StatRow>
          <View style={styles.barWrap}>
            <SegmentBar
              total={data.bar.total}
              segments={[
                { value: data.bar.used, color: Colors.segmentUsed },
                { value: data.bar.thisEvent, color: Colors.primary },
              ]}
            />
          </View>
          <View style={styles.legend}>
            {legend.map((l) => (
              <View key={l.label} style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: l.color }]} />
                <Text style={styles.legendText}>{l.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.outlineCard}>
          <Text style={styles.cardTitle}>확정하면 이렇게 바뀌어요</Text>
          <StatRow label={data.afterRegister.categoryLabel}>
            <Text style={styles.changeText}>
              {formatNumber(data.afterRegister.before)} →{' '}
              <Text style={styles.bold}>{won(data.afterRegister.after)}</Text>
            </Text>
          </StatRow>
          <StatRow label="이번 달 여유 금액">
            <Text style={styles.bigValue}>{won(data.afterRegister.monthlySpare)}</Text>
          </StatRow>
          <Text style={styles.tip}>{data.afterRegister.tip}</Text>
        </View>
      </ScrollView>

      <BottomBar>
        <Notice text={error} />
        <PrimaryButton
          label={remove ? '삭제 확정' : old ? '수정 확정' : '일정 등록하기'}
          disabled={disabled}
          onPress={register}
        />
        <SecondaryButton label={remove ? '돌아가기' : '금액 다시 입력'} onPress={() => router.back()} />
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
  content: {
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 24,
  },
  grayCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  bigValue: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.text,
  },
  value: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  barWrap: {
    marginTop: 4,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  outlineCard: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  changeText: {
    fontSize: 15,
    color: Colors.text,
  },
  bold: {
    fontWeight: '800',
  },
  tip: {
    fontSize: 15,
    lineHeight: 21,
    color: Colors.primary,
  },
});
