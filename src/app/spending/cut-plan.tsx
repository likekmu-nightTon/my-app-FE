import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  BottomBar,
  CheckCard,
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
import { choose } from '@/utils/actions';
import { fundingOptions, distribute, settlementDelta } from '@/data/adjustments';
import type { Leftover } from '@/types/finance';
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
  const [selected, select] = useState<string[]>([]);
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
  const options = p?.options ?? (warning ? fundingOptions(base, warning) : []);
  const picks = options.filter((o) => selected.includes(o.code));
  const chosen = picks[0];
  const split = warning && !p ? distribute(warning, picks, false) : undefined;
  const full = warning && !p ? distribute(warning, picks, true) : undefined;
  const data = {
    remainingDays: remainingDays(base.month),
    subtitle: p
      ? '예상 ' +
        (p.expectedAmount === null ? '미입력' : won(p.expectedAmount)) +
        ' · 실제 ' +
        won(p.actualAmount) +
        ' · 조정 전 여유 ' +
        won(p.availableBeforeAdjustment)
      : '여러 항목을 선택해 초과분을 나눠 충당할 수 있어요.',
    options: options.map(
      (o): CutOption => ({
        id: o.code,
        title: o.label,
        description: p ? optionDescription(o) : '배분액 ' + won(split?.allocations.find((a) => a.optionCode === o.code)?.amount ??
          (o.code === 'USE_AVAILABLE' ? over : o.totalCutAmount)),
        amount: p ? settlementDelta(o) : -(split?.allocations.find((a) => a.optionCode === o.code)?.amount ??
          (o.code === 'USE_AVAILABLE' ? over : o.totalCutAmount)),
        group: o.savingDelta || !Object.keys(o.budgetDelta).length ? 'same' : 'other',
      })
    ),
  };
  const toggle = (code: string) => select((prev) => prev.includes(code) ? prev.filter((id) => id !== code) :
    p ? [code] : [...prev, code]);
  const total = split?.after ?? chosen?.availableAfter ?? p?.availableBeforeAdjustment ?? warning?.available ?? 0;
  const recover = chosen?.savingDelta ?? 0;
  const travelAdd = chosen?.projectedRateAfter;
  const apply = () =>
    void run(async () => {
      if (!chosen || stale) return;
      if (warning && !settlement && split && (picks.length > 1 || !warning.options.some((o) => o.code === chosen.code))) {
        let allocation = split;
        let leftover: Leftover | undefined;
        if (full?.surplus) {
          const decision = await choose('초과분을 충당하고 ' + won(full.surplus) + '을 더 줄일 수 있어요.', ['초과분만 충당', '남는 절감액도 배분']);
          if (decision < 0) return;
          if (decision === 1) {
            const targets: { label: string; value: Leftover }[] = [
              { label: '여유 금액으로 유지', value: { type: 'AVAILABLE' } },
              ...base.finance.goals.map((g) => ({ label: g.name + ' 저축', value: { type: 'GOAL' as const, goalId: g.goalId } })),
              ...base.home.categories.filter((c) => c.category !== warning.category && !selected.includes('CUT_' + c.category))
                .map((c) => ({ label: labels[c.category] + ' 예산 증액', value: { type: 'CATEGORY' as const, category: c.category } })),
            ];
            const sources = picks.map((o) => o.label).join(' · ');
            const target = targets[await choose(sources + '\n남는 ' + won(full.surplus) + ' 배분', targets.map((t) => t.label))];
            if (!target) return;
            allocation = full;
            leftover = target.value;
          }
        }
        const result = await save(base, (api, v) => api.split(v, warning.category, allocation.allocations, leftover));
        const label = '초과분 ' + won(warning.excess) + ' 충당' + (result.leftoverAmount ? ' · 잔액 ' + won(result.leftoverAmount) + ' 배분' : '');
        setReceipt({ base, option: { ...chosen, label, totalCutAmount: allocation.totalCut }, version: result.version });
        router.replace('/spending/confirmed');
        return;
      }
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
          <CheckCard
            key={o.id}
            checked={selected.includes(o.id)}
            title={o.title}
            description={o.description}
            amountText={(o.amount > 0 ? '+' : '') + formatNumber(o.amount)}
            onPress={() => toggle(o.id)}
          />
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
            ? p.difference === null ? '실제 지출 ' + won(p.actualAmount) : p.difference === 0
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
              : warning && chosen && !split ? '초과분을 충당할 수 있도록 재원을 다시 선택해 주세요.' : !options.length
                ? '사용 가능한 조정안이 없어요. 월 계획을 먼저 수정해 주세요.'
                : '')
          }
        />
        <PrimaryButton
          label={p ? '정산 확정' : '선택한 방안 계획에 적용'}
          onPress={apply}
          disabled={stale || pending || !chosen || (!!warning && !p && !split)}
        />
      </BottomBar>
    </View>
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
