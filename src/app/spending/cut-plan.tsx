import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  BottomBar,
  Checkbox,
  PrimaryButton,
  SCREEN_PADDING,
  ScreenHeader,
  SegmentBar,
} from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MOCK_CUT_PLAN, type ConfirmedParams, type CutOption, type CutPlanParams } from '@/data/spending-mock';
import { formatNumber, won } from '@/utils/format';

const data = MOCK_CUT_PLAN;

export default function CutPlanScreen() {
  const params = useLocalSearchParams<CutPlanParams>();
  const over = Number(params.over || 0);

  const [selected, setSelected] = useState<string[]>(data.defaultSelected);
  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const total = data.options.filter((o) => selected.includes(o.id)).reduce((sum, o) => sum + o.amount, 0);
  const recover = Math.min(total, over);
  const travelAdd = Math.max(0, total - over);

  const apply = () => {
    // 목록 순서대로 넘긴다
    const ids = data.options.filter((o) => selected.includes(o.id)).map((o) => o.id);
    const next: ConfirmedParams = { options: ids.join(','), count: String(ids.length) };
    router.push({ pathname: '/spending/confirmed', params: next });
  };

  const renderGroup = (label: string, group: CutOption['group']) => (
    <View style={styles.group}>
      <Text style={styles.sectionLabel}>{label}</Text>
      {data.options
        .filter((o) => o.group === group)
        .map((o) => (
          <OptionCard key={o.id} option={o} checked={selected.includes(o.id)} onPress={() => toggle(o.id)} />
        ))}
    </View>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>
          남은 {data.remainingDays}일 동안{'\n'}
          {won(over)}을 되찾아 볼까요?
        </Text>
        <Text style={styles.subtitle}>{data.subtitle}</Text>

        {renderGroup('식비', 'same')}
        {renderGroup('다른 카테고리', 'other')}

        <View style={styles.darkCard}>
          <View style={styles.darkRow}>
            <Text style={styles.darkLabel}>선택한 방안으로 아끼는 돈</Text>
            <Text style={styles.darkValue}>{won(total)}</Text>
          </View>
          <SegmentBar
            total={total}
            trackColor={Colors.segmentUsed}
            segments={[
              { value: recover, color: Colors.warningBar },
              { value: travelAdd, color: Colors.primary },
            ]}
          />
          <View style={styles.legend}>
            <LegendItem color={Colors.warningBar} label={`초과분 회복 ${formatNumber(recover)}`} />
            <LegendItem color={Colors.primary} label={`여행 예산 추가 ${formatNumber(travelAdd)}`} />
          </View>
        </View>
      </ScrollView>

      <BottomBar>
        <PrimaryButton label="선택한 방안 계획에 적용" onPress={apply} disabled={selected.length === 0} />
      </BottomBar>
    </View>
  );
}

function OptionCard({ option, checked, onPress }: { option: CutOption; checked: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={[styles.card, checked ? styles.cardOn : styles.cardOff]}>
      <View style={styles.checkWrap}>
        <Checkbox checked={checked} />
      </View>
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{option.title}</Text>
        <Text style={styles.cardDesc}>{option.description}</Text>
      </View>
      <Text style={styles.cardAmount}>-{formatNumber(option.amount)}</Text>
    </Pressable>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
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
    paddingTop: 12,
    // 마지막 카드가 하단 버튼에 붙지 않도록
    paddingBottom: 32,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  group: {
    marginTop: 28,
    gap: 12,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 12,
  },
  cardOn: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  cardOff: {
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    // 테두리 두께 차이만큼 보정
    margin: 1,
  },
  checkWrap: {
    paddingTop: 2,
  },
  cardText: {
    flex: 1,
    gap: 6,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  cardDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  cardAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primary,
  },
  darkCard: {
    marginTop: 20,
    backgroundColor: Colors.dark,
    borderRadius: 24,
    padding: 20,
    gap: 16,
  },
  darkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  darkLabel: {
    flexShrink: 1,
    fontSize: 15,
    color: Colors.darkMuted,
  },
  darkValue: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.surface,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 16,
    rowGap: 6,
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
  legendText: {
    fontSize: 14,
    color: Colors.darkMuted,
  },
});
