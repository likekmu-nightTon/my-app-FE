import { router, useLocalSearchParams } from 'expo-router';
import { MonthView, Notice, useFormTask } from '@/components/month-ui';
import { save, type Snapshot } from '@/data/month-store';
import { previewFixed } from '@/data/plan-store';
import type { FixedInput } from '@/types/finance';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PaydaySheet } from '@/components/plan/payday-sheet';
import { PlanButton } from '@/components/plan/plan-button';
import { BottomBar, SCREEN_PADDING, ScreenHeader } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import type { FixedCategory, FixedCycle } from '@/data/plan-mock';
import { formatNumber, won } from '@/utils/format';
import { CYCLE_LABELS, CYCLES, paydayLabel, paydayOptions, scheduleLabel } from '@/utils/plan';

const fixedCategories: { key: FixedCategory; label: string }[] = [
  { key: 'telecom', label: '통신' },
  { key: 'subscription', label: '구독' },
  { key: 'transport', label: '교통' },
  { key: 'housing', label: '주거 · 관리비' },
  { key: 'insurance', label: '보험' },
  { key: 'school', label: '학비 · 교재' },
  { key: 'etc', label: '기타' },
];

const monthlyOf = (amount: number, cycle: FixedCycle) =>
  cycle === 'yearly' ? Math.floor(amount / 12) : cycle === 'weekly' ? amount * 4 : amount;

const defaults = { name: '', category: 'telecom' as const, amount: '', cycle: 'monthly' as const, payday: 1 };
const MAX_DIGITS = 13;

// ---------------------------------------------------------------------------
// [고정 추가] 고정 지출 추가
// ---------------------------------------------------------------------------
export default function AddFixedScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <MonthView>{(data) => <FixedForm key={id ?? 'new'} id={id} data={data} />}</MonthView>;
}
function FixedForm({ data, id }: { data: Snapshot; id?: string }) {
  const item = data.finance.fixedExpenses.find((f) => f.fixedId === Number(id));
  const { pending, run, error } = useFormTask(data.home.version);
  const [name, setName] = useState(item?.name ?? defaults.name);
  const [category, setCategory] = useState<FixedCategory>((item?.category.toLowerCase() as FixedCategory) ?? defaults.category);
  const [amountDigits, setAmountDigits] = useState(String(item?.amount ?? defaults.amount));
  const [cycle, setCycle] = useState<FixedCycle>((item?.cycle.toLowerCase() as FixedCycle) ?? defaults.cycle);
  const [payday, setPayday] = useState(item?.payMonth ?? item?.payDay ?? defaults.payday);
  const [included, setIncluded] = useState(item?.includedInBudget ?? false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const amount = Number(amountDigits || '0');

  const amountText = amountDigits ? won(amount) : '';
  const onChangeAmount = (text: string) => {
    let digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    // 지우기로 "원"만 지워진 경우 → 숫자 한 자리를 지운 것으로 처리
    if (text.length < amountText.length && digits === amountDigits) digits = digits.slice(0, -1);
    setAmountDigits(digits.slice(0, MAX_DIGITS));
  };

  const changeCycle = (next: FixedCycle) => {
    if (next === cycle) return;
    setCycle(next);
    setPayday(paydayOptions(next)[0]);
  };

  // 추가 전 / 후 비교 (지금 [계획] draft 기준)
  const before = {
    fixed: data.finance.totals?.fixedCost ?? 0,
    spare: data?.home.summary?.available ?? 0,
    goalBudget: data?.home.plan?.goal?.monthlySaving ?? 0,
  };
  const added = monthlyOf(amount, cycle);
  const eligible = category === 'transport' || category === 'subscription';
  const input: FixedInput = {
    name: name.trim(), amount, category: category.toUpperCase() as FixedInput['category'],
    cycle: cycle.toUpperCase() as FixedInput['cycle'],
    payDay: cycle === 'yearly' ? (item?.payMonth === payday ? item.payDay : 1) : payday,
    payMonth: cycle === 'yearly' ? payday : null, includedInBudget: eligible && included,
  };
  const after = { ...previewFixed(data, { ...input, monthlyAmount: added, fixedId: item?.fixedId ?? 0 }), goalBudget: before.goalBudget };
  const submit = () => void run(async () => {
    if (id && !item) throw new Error('이미 삭제된 고정비예요.');
    await save(data, (api, v) => api.saveFixed(v, input, item?.fixedId));
    router.back();
  });

  return (
    <View style={styles.screen}>
      <ScreenHeader title={item ? '고정 지출 수정' : '고정 지출 추가'} />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.intro} accessibilityRole={eligible ? 'button' : undefined} onPress={eligible ? () => setIncluded(!included) : undefined}>
            {eligible ? (included ? '기존 예산에 포함 · 눌러서 별도 계산' : '별도 고정비 · 눌러서 기존 예산에 포함') : '반복 지출을 월 단위로 환산해 계획에 반영해요.'}
          </Text>

          <Text style={[styles.label, styles.firstLabel]}>항목 이름</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="예: 휴대폰 요금"
            placeholderTextColor={Colors.textSecondary}
            style={[styles.box, styles.nameInput]}
            returnKeyType="done"
            accessibilityLabel="항목 이름"
          />

          <Text style={styles.label}>카테고리</Text>
          <View style={styles.chips}>
            {fixedCategories.map((c) => {
              const on = c.key === category;
              return (
                <Pressable
                  key={c.key}
                  onPress={() => setCategory(c.key)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>금액</Text>
          <TextInput
            value={amountText}
            onChangeText={onChangeAmount}
            placeholder="0원"
            placeholderTextColor={Colors.textSecondary}
            keyboardType="number-pad"
            style={[styles.box, styles.amountInput]}
            accessibilityLabel="금액"
          />

          <Text style={styles.label}>결제 주기</Text>
          <View style={styles.segment}>
            {CYCLES.map((c) => {
              const on = c === cycle;
              return (
                <Pressable
                  key={c}
                  onPress={() => changeCycle(c)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={[styles.segmentItem, on && styles.segmentItemOn]}>
                  <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{CYCLE_LABELS[c]}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>결제일</Text>
          <Pressable
            onPress={() => setSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`결제일 ${paydayLabel(cycle, payday)}, 바꾸기`}
            style={[styles.box, styles.select]}>
            <Text style={styles.selectText}>{paydayLabel(cycle, payday)}</Text>
            <Icon name={{ ios: 'chevron.down', android: 'expand_more' }} size={16} color={Colors.text} />
          </Pressable>
          <Text style={styles.guide}>
            {scheduleLabel(cycle, payday)}에 {won(amount)}이 나가요
          </Text>

          <View style={styles.preview}>
            <Text style={styles.previewTitle}>추가하면 이렇게 바뀌어요</Text>
            <PreviewRow label="고정 지출 (월)" from={before.fixed} to={after.fixed} />
            <PreviewRow
              label="이번 달 여유 금액"
              from={before.spare}
              to={after.spare}
              toColor={after.spare < 0 ? Colors.danger : Colors.primary}
            />
            <PreviewRow
              label={`${data?.home.plan?.goal?.name ?? '저축'} 예산`}
              from={before.goalBudget}
              to={after.goalBudget}
            />
          </View>
        </ScrollView>

        <BottomBar>
          <Notice text={error} />
          <PlanButton label={item ? '고정 지출 수정' : '고정 지출 저장'} disabled={!name.trim() || amount < 1 || pending} onPress={submit} />
        </BottomBar>
      </KeyboardAvoidingView>

      <PaydaySheet
        visible={sheetOpen}
        cycle={cycle}
        value={payday}
        onClose={() => setSheetOpen(false)}
        onSelect={(v) => {
          setPayday(v);
          setSheetOpen(false);
        }}
      />
    </View>
  );
}

function PreviewRow({ label, from, to, toColor }: { label: string; from: number; to: number; toColor?: string }) {
  return (
    <View style={styles.previewRow}>
      <Text style={styles.previewLabel}>{label}</Text>
      <Text style={styles.previewFrom}>
        {formatNumber(from)} → <Text style={[styles.previewTo, toColor != null && { color: toColor }]}>{won(to)}</Text>
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// styles (기준: iPhone 16, 393pt. 디자인 px / 2.98)
// ---------------------------------------------------------------------------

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
    paddingTop: 4,
    paddingBottom: 24,
  },
  intro: {
    fontSize: 15,
    lineHeight: 21,
    color: Colors.textSecondary,
  },
  label: {
    marginTop: 26,
    marginBottom: 10,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.iconMuted,
  },
  firstLabel: {
    marginTop: 24,
  },
  box: {
    borderWidth: 1.5,
    borderColor: Colors.inputBorder,
    borderRadius: 16,
    paddingHorizontal: 16,
    backgroundColor: Colors.surface,
  },
  nameInput: {
    height: 50,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  amountInput: {
    height: 64,
    fontSize: 30,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },

  // 카테고리 칩
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    height: 42,
    paddingHorizontal: 17,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: {
    backgroundColor: Colors.dark,
  },
  chipOff: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
  },
  chipText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  chipTextOn: {
    color: Colors.surface,
  },

  // 결제 주기 세그먼트
  segment: {
    flexDirection: 'row',
    height: 48,
    padding: 4,
    borderRadius: 18,
    backgroundColor: Colors.card,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  segmentItemOn: {
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  segmentTextOn: {
    fontWeight: '800',
    color: Colors.text,
  },

  // 결제일
  select: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  guide: {
    marginTop: 10,
    fontSize: 15,
    color: Colors.textSecondary,
  },

  // 미리보기
  preview: {
    marginTop: 24,
    padding: 20,
    borderRadius: 22,
    backgroundColor: Colors.card,
    gap: 10,
  },
  previewTitle: {
    marginBottom: 6,
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewLabel: {
    fontSize: 15,
    color: Colors.iconMuted,
  },
  previewFrom: {
    flexShrink: 1,
    textAlign: 'right',
    fontSize: 15,
    color: Colors.text,
  },
  previewTo: {
    fontWeight: '800',
    color: Colors.text,
  },
});
