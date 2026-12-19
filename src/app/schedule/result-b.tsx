import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  BottomBar,
  PrimaryButton,
  RadioCard,
  ResultHero,
  SCREEN_PADDING,
  ScreenHeader,
  SegmentBar,
  StatRow,
} from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MissingReview, useScheduleReview } from '@/components/schedule/review';
import { Notice } from '@/components/month-ui';
import { setReview } from '@/data/review-store';
import { eventShortfalls, optionDescription } from '@/data/month-views';
import { formatNumber, won } from '@/utils/format';

export default function ResultBScreen() {
  const { review, error, disabled } = useScheduleReview();
  const [selectedId, setSelectedId] = useState(review?.code ?? review?.preview.options[0]?.code ?? '');
  if (!review || review.change.action === 'DELETE') return <MissingReview />;
  const { change, preview } = review;
  const subtitle = change.title + ' · ' + change.date + ' · ' + review.category;
  const gap = eventShortfalls(preview);
  const categoryOver = gap.category > 0;
  const over = categoryOver ? gap.category : gap.monthly;
  const remaining = Math.max(0, categoryOver && preview.categoryImpact
    ? preview.categoryImpact.remainingBefore
    : (change.expectedAmount ?? 0) - over);
  const data = {
    overAmount: gap.monthly || gap.category,
    expectedSpend: change.expectedAmount ?? 0,
    categoryRemaining: remaining,
    bar: { remaining, over, total: remaining + over },
    impact: { before: preview.availableBefore ?? 0, after: preview.availableBeforeAdjustment },
    options: preview.options.map((o) => ({ id: o.code, title: o.label, description: optionDescription(o) })),
  };
  const adjust = () => {
    setReview({ ...review, code: selectedId });
    router.push('/schedule/changed-plan');
  };
  return (
    <View style={styles.screen}>
      <ScreenHeader />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResultHero
          tone="over"
          title={
            <>
              {gap.monthly ? '월 예산' : review.category + ' 예산'}보다 <Text style={styles.danger}>{won(data.overAmount)}</Text> 많아요
            </>
          }
          subtitle={subtitle}
        />

        <View style={styles.grayCard}>
          <StatRow label="예상 지출">
            <Text style={styles.bigValue}>{won(data.expectedSpend)}</Text>
          </StatRow>
          <StatRow label={categoryOver ? review.category + ' 남은 예산' : '사용 가능한 금액'}>
            <Text style={styles.value}>{won(data.categoryRemaining)}</Text>
          </StatRow>
          <View style={styles.barWrap}>
            <SegmentBar
              total={data.bar.total}
              segments={[
                { value: data.bar.remaining, color: Colors.segmentUsed },
                { value: data.bar.over, color: Colors.warningBar },
              ]}
            />
          </View>
          <View style={styles.barLabels}>
            <Text style={styles.barLabel}>남은 예산 {formatNumber(data.bar.remaining)}</Text>
            <Text style={styles.overLabel}>{categoryOver ? '항목 초과' : '월 초과'} {formatNumber(data.bar.over)}</Text>
          </View>
          <View style={styles.impactBox}>
            <Text style={styles.impactText}>
              그대로 쓰면 여유 금액이{' '}
              <Text style={styles.bold}>
                {formatNumber(data.impact.before)} → {won(data.impact.after)}
              </Text>
              으로 바뀌어요
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>이렇게 조정해 볼까요?</Text>
        <View style={styles.options}>
          {data.options.map((o) => (
            <RadioCard
              key={o.id}
              selected={selectedId === o.id}
              title={o.title}
              description={o.description}
              onPress={() => setSelectedId(o.id)}
            />
          ))}
        </View>
      </ScrollView>

      <BottomBar>
        <Notice
          text={error || (!data.options.length ? '가능한 방안이 없어요. 예상 금액이나 월 계획을 수정해 주세요.' : '')}
        />
        <PrimaryButton disabled={disabled || !selectedId} label="이 방안으로 계획 조정" onPress={adjust} />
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
  danger: {
    color: Colors.danger,
  },
  grayCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    gap: 14,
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
  barLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  overLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.danger,
  },
  impactBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  impactText: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.text,
  },
  bold: {
    fontWeight: '800',
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 12,
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  options: {
    gap: 12,
  },
});
