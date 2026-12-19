import { router, useLocalSearchParams } from 'expo-router';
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
import { registerEvent } from '@/data/calendar-store';
import {
  MOCK_RESULT_A,
  SCHEDULE_CATEGORY_KEY,
  toShortDate,
  type ScheduleCategory,
  type ScheduleResultParams,
} from '@/data/schedule-mock';
import { parseDotDate } from '@/utils/date';
import { formatNumber, won } from '@/utils/format';

export default function ResultAScreen() {
  const params = useLocalSearchParams<ScheduleResultParams>();
  // TODO: 백엔드 응답으로 교체
  const data = MOCK_RESULT_A;
  const subtitle = [params.name, toShortDate(params.date ?? ''), params.category].filter(Boolean).join(' · ');

  const register = () => {
    const date = parseDotDate(params.date ?? '');
    if (date) {
      const label = params.category ?? '';
      const key = SCHEDULE_CATEGORY_KEY[label as ScheduleCategory] ?? null;
      registerEvent({
        title: params.name ?? '',
        date,
        time: params.time ?? '',
        category: key ?? 'social',
        categoryLabel: key ? undefined : label,
        amount: params.amount ? Number(params.amount) : null,
      });
    }
    // 쌓인 추가 일정 화면(추가 일정, 결과 A)을 비우고 캘린더 탭으로.
    // nonce: 캘린더 탭이 이미 열려 같은 날짜 param을 받았던 경우에도 다시 맞추도록
    if (router.canDismiss()) router.dismissAll();
    router.navigate({
      pathname: '/calendar',
      params: date ? { date, nonce: String(Date.now()) } : {},
    });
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
