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
  goHome,
} from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MonthView, Page, Action, Notice, useTask } from '@/components/month-ui';
import { save, type Snapshot } from '@/data/month-store';
import { getSettlement, setReceipt } from '@/data/spending-review';
import { optionDescription, remainingDays } from '@/data/month-views';
import type { CutOption } from '@/data/spending-mock';
import { labels } from '@/utils/category';
import { formatNumber, won } from '@/utils/format';

export default function CutPlanScreen() {
  return <MonthView>{(snapshot) => <Choices snapshot={snapshot} />}</MonthView>;
}
function Choices({ snapshot }: { snapshot: Snapshot }) {
  const params = useLocalSearchParams<{ category?: string; eventId?: string }>();
  const [settlement] = useState(() => (params.eventId ? getSettlement() : undefined));
  const [base] = useState(settlement?.base ?? snapshot);
  const { pending, error, run } = useTask();
  const [id, select] = useState('');
  const warning = base.home.warnings.find((w) => w.category === params.category);
  if ((params.eventId && String(settlement?.event.eventId) !== params.eventId) || (!warning && !settlement))
    return (
      <Page title="계획">
        <Action label="현재 내역 확인" onPress={goHome} />
      </Page>
    );
  const p = settlement?.preview;
  const over = warning?.excess ?? Math.abs(p?.difference ?? 0);
  const stale = base.month !== snapshot.month || base.home.version !== snapshot.home.version;
  const options = p?.options ?? warning?.options ?? [];
  const chosen = options.find((o) => o.code === id);
  const data = {
    remainingDays: remainingDays(base.month),
    subtitle: p
      ? '예상 ' +
        won(p.expectedAmount) +
        ' · 실제 ' +
        won(p.actualAmount) +
        ' · 조정 전 여유 ' +
        won(p.availableBeforeAdjustment)
      : '예산을 조정할 방안을 하나 선택해 주세요.',
    options: options.map(
      (o): CutOption => ({
        id: o.code,
        title: o.label,
        description: optionDescription(o),
        amount: Math.max(Math.abs(o.savingDelta), ...Object.values(o.budgetDelta).map(Math.abs), 0),
        group: o.savingDelta || !Object.keys(o.budgetDelta).length ? 'same' : 'other',
      })
    ),
  };
  const selected = id ? [id] : [];
  const toggle = (code: string) => select(id === code ? '' : code);
  const total = chosen?.availableAfter ?? p?.availableBeforeAdjustment ?? warning?.available ?? 0;
  const recover = chosen?.savingDelta ?? 0;
  const travelAdd = chosen?.projectedRateAfter;
  const apply = () =>
    void run(async () => {
      if (!chosen || stale) return;
      const result = await save(base, (api, v) =>
        settlement
          ? api.settle(v, settlement.event.eventId, settlement.preview.actualAmount, chosen.code)
          : api.adjust(v, warning!.category, chosen.code)
      );
      setReceipt({ base, option: chosen, settlement, version: result.version });
      router.replace('/spending/confirmed');
    });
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
          {settlement ? settlement.event.title : warning && labels[warning.category] + ' 예산'}
          {'\n'}
          {p
            ? p.difference === 0
              ? '예상과 같아요'
              : won(over) + (p.difference > 0 ? ' 적게 썼어요' : ' 더 썼어요')
            : won(over) + ' 초과했어요'}
        </Text>
        <Text style={styles.subtitle}>{data.subtitle}</Text>

        {data.options.some((o) => o.group === 'same') && renderGroup('저축 · 여유 금액', 'same')}
        {data.options.some((o) => o.group === 'other') && renderGroup('다른 카테고리', 'other')}

        <View style={styles.darkCard}>
          <View style={styles.darkRow}>
            <Text style={styles.darkLabel}>조정 후 여유 금액</Text>
            <Text style={styles.darkValue}>{won(total)}</Text>
          </View>
          <SegmentBar
            total={Math.abs(total) + Math.abs(recover)}
            trackColor={Colors.segmentUsed}
            segments={[
              { value: Math.abs(recover), color: Colors.warningBar },
              { value: Math.abs(total), color: Colors.primary },
            ]}
          />
          <View style={styles.legend}>
            <LegendItem color={Colors.warningBar} label={`저축 증감 ${formatNumber(recover)}`} />
            <LegendItem color={Colors.primary} label={`예상 달성률 ${travelAdd == null ? '-' : travelAdd + '%'}`} />
          </View>
        </View>
      </ScrollView>

      <BottomBar>
        <Notice
          text={
            error ||
            (stale && !pending
              ? '최신 내역에서 다시 미리보기해 주세요.'
              : !options.length
                ? '사용 가능한 조정안이 없어요. 월 계획을 먼저 수정해 주세요.'
                : '')
          }
        />
        <PrimaryButton
          label={p ? '정산 확정' : '선택한 방안 계획에 적용'}
          onPress={apply}
          disabled={stale || pending || !chosen}
        />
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
      <Text style={styles.cardAmount}>{formatNumber(option.amount)}</Text>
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
