import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { BudgetSheet } from '@/components/plan/budget-sheet';
import { PlanButton } from '@/components/plan/plan-button';
import { ProgressBar } from '@/components/progress-bar';
import { BottomBar, SCREEN_PADDING, ScreenHeader } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import type { CategoryKey } from '@/data/mock';
import { MOCK_PLAN, type FixedExpense, type VariableMeta } from '@/data/plan-mock';
import {
  isDirty,
  planTotals,
  resetDraft,
  saveDraft,
  setAutoSave,
  setVariableAmount,
  usePlanStore,
} from '@/data/plan-store';
import { formatNumber, won } from '@/utils/format';

// ---------------------------------------------------------------------------
// [계획] 이번 달 지출 계획
// ---------------------------------------------------------------------------
export default function PlanScreen() {
  const store = usePlanStore();
  const { draft } = store;
  const totals = planTotals(draft);
  const dirty = isDirty(store);

  // 시트에 띄울 항목. 닫힐 때 내용이 사라지지 않도록 visible과 따로 둔다
  const [sheetKey, setSheetKey] = useState<CategoryKey | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetItem = MOCK_PLAN.variableMeta.find((m) => m.key === sheetKey) ?? null;
  const sheetCurrent = draft.variable.find((v) => v.key === sheetKey)?.amount ?? 0;

  // 화면을 떠나면 저장하지 않은 수정 내용은 버린다
  useEffect(() => () => resetDraft(), []);

  const openSheet = (key: CategoryKey) => {
    setSheetKey(key);
    setSheetOpen(true);
  };

  // 알림이 떠 있는 동안 다시 눌러 중복 저장되지 않도록 (버튼은 확인 전까지 활성 모양 유지)
  const saveAlertOpen = useRef(false);
  const save = () => {
    if (saveAlertOpen.current) return;
    saveAlertOpen.current = true;
    Alert.alert(
      '계획을 저장했어요',
      undefined,
      [
        {
          text: '확인',
          onPress: () => {
            saveAlertOpen.current = false;
            console.log('[plan] save', JSON.stringify({ ...draft, totals }, null, 2));
            // TODO: 백엔드 저장 및 홈 반영
            saveDraft();
          },
        },
      ],
      { cancelable: false },
    );
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title={`${MOCK_PLAN.month}월 지출 계획`} />

      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SummaryCard totals={totals} />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>변동 지출</Text>
          <Text style={styles.sectionHint}>− / + 는 1만 원 단위</Text>
        </View>
        <View style={styles.list}>
          {MOCK_PLAN.variableMeta.map((meta) => (
            <VariableCard
              key={meta.key}
              meta={meta}
              amount={draft.variable.find((v) => v.key === meta.key)?.amount ?? 0}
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
          {draft.fixed.map((f, i) => (
            <FixedRow key={f.id} item={f} first={i === 0} />
          ))}
        </View>

        <View style={[styles.card, styles.autoSave]}>
          <View style={styles.flex}>
            <Text style={styles.autoSaveTitle}>여유 금액 자동 저축</Text>
            <Text style={styles.autoSaveDesc}>월말에 남은 여유 금액을 {MOCK_PLAN.goalTitle} 목표로 옮겨요</Text>
          </View>
          <Switch
            value={draft.autoSave}
            onValueChange={setAutoSave}
            trackColor={{ true: Colors.primary, false: Colors.track }}
            ios_backgroundColor={Colors.track}
            thumbColor={Colors.surface}
            accessibilityLabel="여유 금액 자동 저축"
          />
        </View>
      </ScrollView>

      <BottomBar>
        <PlanButton label="이 계획 저장하기" disabled={!dirty} onPress={save} />
      </BottomBar>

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
        <Text style={styles.summaryLabel}>− 고정 지출</Text>
        <Text style={styles.summaryValue}>{won(totals.fixed)}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>− 변동 지출 계획</Text>
        <Text style={styles.summaryValue}>{won(totals.variable)}</Text>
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

function VariableCard({ meta, amount, onOpen }: { meta: VariableMeta; amount: number; onOpen: () => void }) {
  const diff = amount - meta.lastMonth;
  const note =
    diff < 0
      ? { text: `지난달보다 ${won(-diff)} 아껴요`, color: Colors.primary }
      : diff === 0
        ? { text: '지난달과 같아요', color: Colors.textSecondary }
        : { text: `지난달보다 ${won(diff)} 더 써요`, color: Colors.danger };
  const step = MOCK_PLAN.step;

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
        <ProgressBar
          ratio={amount / MOCK_PLAN.barMax}
          height={6}
          color={diff > 0 ? Colors.warningBar : Colors.primary}
        />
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

function FixedRow({ item, first }: { item: FixedExpense; first: boolean }) {
  return (
    <View style={[styles.fixedRow, !first && styles.fixedRowDivider]}>
      <View style={styles.flex}>
        <Text style={styles.fixedName}>{item.name}</Text>
        <Text style={styles.fixedDesc}>{item.description}</Text>
      </View>
      <Text style={styles.fixedAmount}>{won(item.amount)}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// styles (기준: iPhone 16, 393pt. 디자인 px / 2.98)
// ---------------------------------------------------------------------------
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
