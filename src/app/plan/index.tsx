import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { BudgetSheet } from '@/components/plan/budget-sheet';
import { PlanButton } from '@/components/plan/plan-button';
import { ProgressBar } from '@/components/progress-bar';
import { BottomBar, SCREEN_PADDING, ScreenHeader, goHome } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { SetupSheet, type Section } from '@/components/plan/setup-sheet';
import { MonthView, Notice, useTask } from '@/components/month-ui';
import { apiFor, requestPreview, save as persist, type Snapshot } from '@/data/month-store';
import { planTotals, previousFixed } from '@/data/plan-store';
import { savingsData } from '@/data/month-views';
import { categories, type Category as CategoryKey, type Plan } from '@/types/api';
import { choose } from '@/utils/actions';
import { todayKey } from '@/utils/date';
import { scheduleLabel } from '@/utils/plan';
import type { FixedCycle } from '@/data/plan-mock';
import type { Fixed } from '@/types/finance';
import { labels, blankPlan, editCategory } from '@/utils/category';
import { formatNumber, won } from '@/utils/format';
type VariableMeta = { key: CategoryKey; name: string; lastMonth: number; recommended?: number };

// ---------------------------------------------------------------------------
// [계획] 이번 달 지출 계획
// ---------------------------------------------------------------------------
export default function PlanScreen() {
  return <MonthView allowEmpty>{(snapshot) => <Editor key={snapshot.month} snapshot={snapshot} />}</MonthView>;
}

function Editor({ snapshot }: { snapshot: Snapshot }) {
  const params = useLocalSearchParams<{ edit?: string; reduce?: string; version?: string }>();
  const [base, setBase] = useState(snapshot);
  const [draft, setDraft] = useState<Plan>(() => {
    const plan = base.home.plan ?? blankPlan();
    if (!params.reduce || Number(params.version) !== base.home.version) return plan;
    const budget = { ...plan.budget };
    const selected = params.reduce.split(',');
    for (const tip of savingsData(base).tips) {
      const amount = budget[tip.category];
      if (amount !== undefined && selected.includes(tip.category)) budget[tip.category] = amount - tip.amount;
    }
    return { ...plan, budget };
  });
  const [section, open] = useState<Section | null>(
    params.edit === 'income' || params.edit === 'goal' ? params.edit : base.home.plan ? null : 'setup'
  );
  const [recommended, suggest] = useState<Plan['budget']>();
  const { pending, error, run } = useTask();
  const stale = base.home.version !== snapshot.home.version;
  const [carry, setCarry] = useState<{ items: Fixed[]; error?: string }>();
  const needsCarry = !base.home.plan && !base.finance.fixedExpenses.length;
  useEffect(() => {
    if (!needsCarry) return;
    let active = true;
    void previousFixed(base.month, (month) => apiFor(month).finance()).then(
      (items) => { if (active) setCarry({ items }); },
      () => { if (active) setCarry({ items: [], error: '이월 고정비를 확인하지 못했어요. 저장 후 여유 금액을 확인해 주세요.' }); }
    );
    return () => { active = false; };
  }, [needsCarry, base.month]);
  const fixedExpenses = needsCarry ? carry?.items ?? [] : base.finance.fixedExpenses;
  const totals = planTotals(draft, base, fixedExpenses);
  const dirty = !base.home.plan || JSON.stringify(draft) !== JSON.stringify(base.home.plan);
  // 고정비·자동 저축을 저장하면 최신 합계를 표시하되, 다른 곳에서 변경한 경우 작성 중인 계획은 유지한다.
  if (stale && !dirty) {
    setBase(snapshot);
    setDraft(snapshot.home.plan ?? blankPlan());
    suggest(undefined);
  }
  const auto = base.finance.autoSaving;
  const primary = base.finance.goals.find((g) => g.primary);
  const guard = () => {
    if (stale) throw new Error('먼저 최신 계획을 불러와 주세요.');
    if (dirty) throw new Error('먼저 변경한 월 계획을 저장해 주세요.');
  };
  const openFixed = (item?: Fixed) => void run(async () => {
    guard();
    if (!item) return router.push('/plan/add-fixed');
    const { items } = await requestPreview(base, (api) => api.fixedExpenses());
    const fixed = items.find((row) => row.fixedId === item.fixedId);
    if (!fixed) throw new Error('이미 삭제된 고정 지출이에요.');
    router.push({ pathname: '/plan/add-fixed', params: { id: fixed.fixedId } });
  });
  const removeFixed = (item: Fixed) => void run(async () => {
    guard();
    if (await choose(item.name + ' 고정 지출을 삭제할까요?', ['삭제']) === 0)
      await persist(base, (api, v) => api.deleteFixed(v, item.fixedId));
  });
  const toggleAuto = (on: boolean) => void run(async () => {
    guard();
    if (on && !primary) throw new Error('저축 목표를 먼저 등록해 주세요.');
    let target = primary;
    if (on && base.finance.goals.length > 1) {
      const index = await choose('자동 저축할 목표', base.finance.goals.map((g) => g.name));
      if (index < 0) return;
      target = base.finance.goals[index];
    }
    await persist(base, (api, v) => api.setAutoSaving(v, on ? target!.goalId : null));
  });
  const canExecute = auto.enabled && !auto.processedOn && base.month < todayKey().slice(0, 7);
  const execute = () => void run(async () => {
    guard();
    if (!canExecute) return;
    const { item } = await requestPreview(base, (api) => api.autoSaving());
    const goal = base.finance.goals.find((g) => g.goalId === item.goalId);
    if (!goal || !item.enabled || item.processedOn) throw new Error('자동 저축 설정을 다시 확인해 주세요.');
    if (await choose(goal.name + '에 남은 여유 금액을 지금 적립할까요?', ['적립']) === 0)
      await persist(base, (api, v) => api.executeAutoSaving(v));
  });
  const [sheetKey, setSheetKey] = useState<CategoryKey | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const variableMeta: VariableMeta[] = categories.map((key) => ({
    key,
    name: labels[key],
    lastMonth: draft.last[key] ?? 0,
    recommended: recommended?.[key],
  }));
  const sheetItem = variableMeta.find((m) => m.key === sheetKey) ?? null;
  const sheetCurrent = sheetKey ? draft.budget[sheetKey] ?? 0 : 0;
  const setVariableAmount = (key: CategoryKey, amount: number) =>
    setDraft(editCategory(draft, key, { budget: Math.max(0, amount) }));
  const openSheet = (key: CategoryKey) => {
    setSheetKey(key);
    setSheetOpen(true);
  };
  const save = () =>
    void run(async () => {
      if (stale) {
        setBase(snapshot);
        setDraft(snapshot.home.plan ?? blankPlan());
        suggest(undefined);
        return;
      }
      if (primary && !draft.goal) {
        const { goal: _goal, ...original } = base.home.plan!;
        const { goal: _next, ...next } = draft;
        if (JSON.stringify(original) !== JSON.stringify(next))
          throw new Error('목표 삭제는 다른 계획 변경과 따로 저장해 주세요.');
        await persist(base, (api, v) => api.deleteGoal(v, primary.goalId));
      } else {
        await persist(base, (api, v) => api.savePlan(v, draft));
      }
      goHome();
    });
  return (
    <View style={styles.screen} pointerEvents={pending ? 'none' : 'auto'}>
      <ScreenHeader title={`${Number(base.month.slice(-2))}월 지출 계획`} />

      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => open('income')} accessibilityRole="button" accessibilityLabel="월 수입 수정">
          <SummaryCard totals={totals} />
        </Pressable>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>변동 지출</Text>
          <Text accessibilityRole="button" onPress={() => open('priority')} style={styles.sectionHint}>
            지난달 지출 · 우선순위 ›
          </Text>
        </View>
        <View style={styles.list}>
          {variableMeta.map((meta) => (
            <VariableCard
              key={meta.key}
              meta={meta}
              setVariableAmount={setVariableAmount}
              amount={draft.budget[meta.key] ?? 0}
              onOpen={() => openSheet(meta.key)}
            />
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>고정 지출</Text>
          <Pressable onPress={() => openFixed()} hitSlop={10} accessibilityRole="button">
            <Text style={styles.addLink}>+ 항목 추가</Text>
          </Pressable>
        </View>
        <View style={[styles.card, styles.fixedCard]}>
          {!fixedExpenses.length && <Text style={styles.fixedDesc}>등록한 고정 지출이 없어요.</Text>}
          {fixedExpenses.map((item, i) => (
            <Pressable key={item.fixedId === 0 ? `preview-${i}` : item.fixedId} style={[styles.fixedRow, i > 0 && styles.fixedRowDivider]}
              disabled={!base.home.plan}
              accessibilityRole="button" accessibilityHint={base.home.plan ? '눌러서 수정, 길게 눌러 삭제' : '계획 저장 후 수정 가능'}
              onPress={() => openFixed(item)} onLongPress={() => removeFixed(item)}>
              <View style={styles.flex}>
                <Text style={styles.fixedName}>{item.name}</Text>
                <Text style={styles.fixedDesc}>
                  {scheduleLabel(item.cycle.toLowerCase() as FixedCycle, item.payMonth ?? item.payDay)} · {won(item.amount)}
                  {item.includedInBudget ? ' · 예산 포함' : ''}
                </Text>
              </View>
              <Text style={styles.fixedAmount}>{won(item.monthlyAmount)}</Text>
            </Pressable>
          ))}
        </View>

        <View style={[styles.card, styles.autoSave]}>
          <View style={styles.flex}>
            <Text style={styles.autoSaveTitle} onPress={() => open('goal')}>
              저축 목표 수정 ›
            </Text>
            <Text style={styles.autoSaveDesc} onPress={canExecute ? execute : undefined}>
              {auto.processedOn ? won(auto.amount) + ' 자동 저축 완료'
                : auto.enabled ? base.finance.goals.find((g) => g.goalId === auto.goalId)?.name + (canExecute ? ' · 지금 적립하기' : ' · 월말 자동 저축')
                : '여유 금액 자동 저축'}
            </Text>
          </View>
          <Switch
            value={auto.enabled}
            onValueChange={toggleAuto}
            disabled={pending || !!auto.processedOn}
            trackColor={{ true: Colors.primary, false: Colors.track }}
            ios_backgroundColor={Colors.track}
            thumbColor={Colors.surface}
            accessibilityLabel="여유 금액 자동 저축"
          />
        </View>
      </ScrollView>

      <BottomBar>
        <Notice text={error || (needsCarry ? carry?.error : undefined)} />
        <PlanButton
          label={stale ? '최신 계획 불러오기 (작성 내용 초기화)' : '이 계획 저장하기'}
          disabled={pending || (needsCarry && !carry) || (!dirty && !stale)}
          onPress={save}
        />
      </BottomBar>

      {section && (
        <SetupSheet
          key={section}
          section={section}
          month={base.month}
          value={draft}
          onClose={() => open(null)}
          onApply={(next, auto) => {
            suggest(auto ? next.budget : undefined);
            setDraft(next);
            open(null);
          }}
        />
      )}
      <BudgetSheet
        visible={sheetOpen}
        item={sheetItem}
        current={sheetCurrent}
        spare={totals.spare}
        spareAfter={(amount) => sheetKey
          ? planTotals(editCategory(draft, sheetKey, { budget: amount }), base, fixedExpenses).spare
          : totals.spare}
        onClose={() => setSheetOpen(false)}
        onApply={(amount) => {
          if (sheetKey) setVariableAmount(sheetKey, amount);
          setSheetOpen(false);
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// parts
// ---------------------------------------------------------------------------
function SummaryCard({ totals }: { totals: ReturnType<typeof planTotals> }) {
  return (
    <View style={styles.summary}>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>월 수입</Text>
        <Text style={styles.summaryIncome}>{won(totals.income)}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>− 고정비 · 일정 · 저축</Text>
        <Text style={styles.summaryValue}>{won(totals.fixed + totals.events + totals.saving)}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>− 변동 지출 계획</Text>
        <Text style={styles.summaryValue}>{won(totals.budget + totals.over)}</Text>
      </View>
      <View style={styles.summaryDivider} />
      <View style={[styles.summaryRow, styles.spareRow]}>
        <Text style={styles.spareLabel}>이번 달 여유 금액</Text>
        <Text
          style={[styles.spareValue, totals.spare < 0 && styles.spareNegative]}
          numberOfLines={1}
          adjustsFontSizeToFit>
          {won(totals.spare)}
        </Text>
      </View>
    </View>
  );
}

function VariableCard({
  meta,
  amount,
  onOpen,
  setVariableAmount,
}: {
  setVariableAmount: (key: CategoryKey, n: number) => void;
  meta: VariableMeta;
  amount: number;
  onOpen: () => void;
}) {
  const diff = amount - meta.lastMonth;
  const note =
    diff < 0
      ? { text: `지난달보다 ${won(-diff)} 아껴요`, color: Colors.primary }
      : diff === 0
        ? { text: '지난달과 같아요', color: Colors.textSecondary }
        : { text: `지난달보다 ${won(diff)} 더 써요`, color: Colors.danger };
  const step = 10000;

  return (
    <View style={[styles.card, styles.variableCard]}>
      <View style={styles.variableTop}>
        <Text style={styles.variableName} numberOfLines={1}>
          {meta.name}
        </Text>
        <RoundButton
          sign="minus"
          label={`${meta.name} 1만 원 줄이기`}
          onPress={() => setVariableAmount(meta.key, amount - step)}
        />
        <Pressable
          onPress={onOpen}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${meta.name} 예산 입력`}>
          <Text style={styles.variableAmount} numberOfLines={1}>
            {formatNumber(amount)}
          </Text>
        </Pressable>
        <RoundButton
          sign="plus"
          label={`${meta.name} 1만 원 늘리기`}
          onPress={() => setVariableAmount(meta.key, amount + step)}
        />
      </View>
      <View style={styles.variableBar}>
        <ProgressBar ratio={amount / 300000} height={6} color={diff > 0 ? Colors.warningBar : Colors.primary} />
      </View>
      <Text style={[styles.variableNote, { color: note.color }]}>{note.text}</Text>
    </View>
  );
}

function RoundButton({ sign, label, onPress }: { sign: 'plus' | 'minus'; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.round, pressed && styles.roundPressed]}>
      <Icon
        name={sign === 'plus' ? { ios: 'plus', android: 'add' } : { ios: 'minus', android: 'remove' }}
        size={13}
        color={Colors.text}
      />
    </Pressable>
  );
}

const CARD_PADDING = 16;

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
    paddingTop: 8,
    paddingBottom: 24, // 마지막 카드가 하단 버튼에 붙지 않도록
  },

  // 검정 요약 카드
  summary: {
    backgroundColor: Colors.dark,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 22,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 29,
  },
  summaryLabel: {
    fontSize: 15,
    color: Colors.darkMuted,
  },
  summaryIncome: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.surface,
  },
  summaryValue: {
    fontSize: 15,
    color: Colors.surface,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: Colors.darkSegmentGray,
    marginTop: 12,
    marginBottom: 14,
  },
  spareRow: {
    gap: 12,
  },
  spareLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.surface,
  },
  spareValue: {
    flexShrink: 1,
    fontSize: 34,
    fontWeight: '800',
    color: Colors.surface,
    letterSpacing: -0.8,
  },
  spareNegative: {
    color: Colors.warningBar,
  },

  // 섹션
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionHint: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  addLink: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary,
  },
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    paddingHorizontal: CARD_PADDING,
  },

  // 변동 지출
  variableCard: {
    paddingTop: 16,
    paddingBottom: 17,
  },
  variableTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  variableName: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  variableAmount: {
    minWidth: 72,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  round: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundPressed: {
    backgroundColor: Colors.iconCircle,
  },
  variableBar: {
    marginTop: 12,
  },
  variableNote: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: '500',
  },

  // 고정 지출
  fixedCard: {
    paddingVertical: 4,
  },
  fixedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 17,
  },
  fixedRowDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  fixedName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  fixedDesc: {
    marginTop: 5,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  fixedAmount: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },

  // 자동 저축
  autoSave: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
    paddingVertical: 18,
  },
  autoSaveTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  autoSaveDesc: {
    marginTop: 5,
    fontSize: 13,
    color: Colors.textSecondary,
  },
});
