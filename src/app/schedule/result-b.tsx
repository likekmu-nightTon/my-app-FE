import { router, useLocalSearchParams } from 'expo-router';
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
import { MOCK_RESULT_B, toShortDate, type ChangedPlanParams, type ScheduleResultParams } from '@/data/schedule-mock';
import { formatNumber, won } from '@/utils/format';

export default function ResultBScreen() {
  const params = useLocalSearchParams<ScheduleResultParams>();
  // TODO: 백엔드 응답으로 교체
  const data = MOCK_RESULT_B;
  const subtitle = [params.name, toShortDate(params.date ?? ''), params.category].filter(Boolean).join(' · ');
  const [selectedId, setSelectedId] = useState(data.options[0].id);

  const adjust = () => {
    const next: ChangedPlanParams = {
      name: params.name ?? '',
      date: params.date ?? '',
      category: params.category ?? '',
      amount: params.amount ?? String(data.expectedSpend),
      option: selectedId,
    };
    router.push({ pathname: '/schedule/changed-plan', params: next });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResultHero
          tone="over"
          title={
            <>
              예산보다 <Text style={styles.danger}>{won(data.overAmount)}</Text> 많아요
            </>
          }
          subtitle={subtitle}
        />

        <View style={styles.grayCard}>
          <StatRow label="예상 지출">
            <Text style={styles.bigValue}>{won(data.expectedSpend)}</Text>
          </StatRow>
          <StatRow label="카테고리 남은 예산">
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
            <Text style={styles.overLabel}>초과 {formatNumber(data.bar.over)}</Text>
          </View>
          <View style={styles.impactBox}>
            <Text style={styles.impactText}>
              그대로 쓰면 {data.impact.goalName} 예산이{' '}
              <Text style={styles.bold}>
                {formatNumber(data.impact.before)} → {won(data.impact.after)}
              </Text>
              으로 줄어요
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
        <PrimaryButton label="이 방안으로 계획 조정" onPress={adjust} />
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
