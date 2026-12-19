import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { BudgetSheet } from '@/components/plan/budget-sheet';
import { PlanButton } from '@/components/plan/plan-button';
import { ProgressBar } from '@/components/progress-bar';
import { BottomBar, SCREEN_PADDING, ScreenHeader, goHome } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { SetupSheet, type Section } from '@/components/plan/setup-sheet';
import { MonthView, Notice, useTask } from '@/components/month-ui';
import { save as persist, type Snapshot } from '@/data/month-store';
import { planTotals } from '@/data/plan-store';
import { savingsData } from '@/data/month-views';
import { categories, type Category as CategoryKey, type Plan } from '@/types/api';
import { labels, blankPlan } from '@/utils/category';
import { formatNumber, won } from '@/utils/format';
type VariableMeta = { key: CategoryKey; name: string; lastMonth: number; spent: number; recommended?: number };

// ---------------------------------------------------------------------------
// [계획] 이번 달 지출 계획
// ---------------------------------------------------------------------------
export default function PlanScreen() {
  return <MonthView allowEmpty>{(snapshot) => <Editor snapshot={snapshot} />}</MonthView>;
}

function Editor({ snapshot }: { snapshot: Snapshot }) {
  const params = useLocalSearchParams<{ edit?: string; reduce?: string; version?: string }>();
  const [base, setBase] = useState(snapshot);
  const [draft, setDraft] = useState<Plan>(() => {
    const plan = base.home.plan ?? blankPlan();
    if (!params.reduce || Number(params.version) !== base.home.version) return plan;
    const budget = { ...plan.budget };
    for (const tip of savingsData(base).tips)
      if (params.reduce.split(',').includes(tip.category)) budget[tip.category] -= tip.amount;
    return { ...plan, budget };
  });
  const [section, open] = useState<Section | null>(
    params.edit === 'income' || params.edit === 'goal' ? params.edit : base.home.plan ? null : 'setup'
  );
  const [recommended, suggest] = useState<Plan['budget']>();
  const { pending, error, run } = useTask();
  const stale = base.home.version !== snapshot.home.version;
  const totals = planTotals(draft, base);
  const dirty = JSON.stringify(draft) !== JSON.stringify(base.home.plan);
  const [sheetKey, setSheetKey] = useState<CategoryKey | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const variableMeta: VariableMeta[] = categories.map((key) => ({
    key,
    name: labels[key],
    lastMonth: draft.last[key],
    recommended: recommended?.[key],
    spent: base.home.categories.find((c) => c.category === key)?.spent ?? 0,
  }));
  const sheetItem = variableMeta.find((m) => m.key === sheetKey) ?? null;
  const sheetCurrent = sheetKey ? draft.budget[sheetKey] : 0;
  const setVariableAmount = (key: CategoryKey, amount: number) =>
    setDraft({ ...draft, budget: { ...draft.budget, [key]: Math.max(0, amount) } });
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
      await persist(base, (api, v) => api.savePlan(v, draft));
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
              amount={draft.budget[meta.key]}
              onOpen={() => openSheet(meta.key)}
            />
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>고정 지출</Text>
          <Pressable onPress={() => router.push('/plan/add-fixed')} hitSlop={10} accessibilityRole="button">
            <Text style={styles.addLink}>+ 항목 추가</Text>
          </Pressable>
        </View>
        <View style={[styles.card, styles.fixedCard]}>
          <Text style={styles.fixedDesc}>고정비는 월 예산에 직접 포함해 주세요.</Text>
        </View>

        <View style={[styles.card, styles.autoSave]}>
          <View style={styles.flex}>
            <Text style={styles.autoSaveTitle} onPress={() => open('goal')}>
              저축 목표 수정 ›
            </Text>
            <Text style={styles.autoSaveDesc}>
              {draft.goal ? draft.goal.name + ' · 월 ' + won(totals.saving) : '저축 목표를 설정해 주세요.'} · 자동 저축
              미지원
            </Text>
          </View>
          <Switch
            value={false}
            disabled
            trackColor={{ true: Colors.primary, false: Colors.track }}
            ios_backgroundColor={Colors.track}
            thumbColor={Colors.surface}
            accessibilityLabel="여유 금액 자동 저축"
          />
        </View>
      </ScrollView>

      <BottomBar>
        <Notice text={error} />
        <PlanButton
          label={stale ? '최신 계획 불러오기 (작성 내용 초기화)' : '이 계획 저장하기'}
          disabled={pending || (!dirty && !stale)}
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
        <Text style={styles.summaryLabel}>− 일정 · 저축</Text>
        <Text style={styles.summaryValue}>{won(totals.events + totals.saving)}</Text>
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
