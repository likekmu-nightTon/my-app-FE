import { router, useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  BottomBar,
  goHome,
  PrimaryButton,
  ResultHero,
  SCREEN_PADDING,
  ScreenHeader,
  SecondaryButton,
  SegmentBar,
  StatRow,
} from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MOCK_RESULT_A, toShortDate, type ScheduleResultParams } from '@/data/schedule-mock';
import { formatNumber, won } from '@/utils/format';

export default function ResultAScreen() {
  const params = useLocalSearchParams<ScheduleResultParams>();
  // TODO: 백엔드 응답으로 교체
  const data = MOCK_RESULT_A;
  const subtitle = [params.name, toShortDate(params.date ?? ''), params.category].filter(Boolean).join(' · ');

  const register = () => {
    console.log('[schedule] register', params);
    Alert.alert('일정을 등록했어요', undefined, [{ text: '확인', onPress: goHome }]);
  };

  const legend = [
    { color: Colors.segmentUsed, label: `이미 사용 ${formatNumber(data.bar.used)}` },
    { color: Colors.primary, label: `이번 일정 ${formatNumber(data.bar.thisEvent)}` },
    { color: Colors.track, label: `남음 ${formatNumber(data.bar.left)}` },
  ];

  return (
    <View style={styles.screen}>
      <ScreenHeader title="지출 적정성 확인하기" />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ResultHero tone="ok" title={data.title} subtitle={subtitle} />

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
          <Text style={styles.cardTitle}>등록하면 이렇게 바뀌어요</Text>
          <StatRow label={data.afterRegister.categoryLabel}>
            <Text style={styles.changeText}>
              {formatNumber(data.afterRegister.before)} →{' '}
              <Text style={styles.bold}>{won(data.afterRegister.after)}</Text>
            </Text>
          </StatRow>
          <StatRow label="이번 달 여유 금액">
            <Text style={styles.bigValue}>{won(data.afterRegister.monthlySpare)} 유지</Text>
          </StatRow>
          <Text style={styles.tip}>{data.afterRegister.tip}</Text>
        </View>
      </ScrollView>

      <BottomBar>
        <PrimaryButton label="일정 등록하기" onPress={register} />
        <SecondaryButton label="금액 다시 입력" onPress={() => router.back()} />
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
