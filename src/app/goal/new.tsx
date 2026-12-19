import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Icon } from '@/components/icon';
import { DatePickerSheet } from '@/components/schedule/date-picker-sheet';
import { BottomBar, CheckCard, PrimaryButton, SCREEN_PADDING, ScreenHeader } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { GOAL_CATEGORIES, goalLabels, goalCode, type GoalCategory } from '@/data/goal-mock';
import { MonthView, Notice, useFormTask } from '@/components/month-ui';
import { save, type Snapshot } from '@/data/month-store';
import { savingsData } from '@/data/month-views';
import { choose } from '@/utils/actions';
import { dateKey, formatDotDate, parseDateKey, todayKey } from '@/utils/date';
import { formatNumber, won } from '@/utils/format';
import { newGoalNumbers } from '@/utils/goal';

function tomorrow(today: string) {
  const { year, month, day } = parseDateKey(today);
  const d = new Date(year, month - 1, day + 1);
  return dateKey(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** "60,000원" 입력칸 → 숫자만. 지우기로 "원"만 지워지면 숫자 한 자리를 지운 것으로 처리 */
const nextDigits = (text: string, prevText: string, prevDigits: string) => {
  let digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (text.length < prevText.length && digits === prevDigits) digits = digits.slice(0, -1);
  return digits.slice(0, 12);
};

// ---------------------------------------------------------------------------
// [새 목표] 새 목표 추가
// ---------------------------------------------------------------------------
export default function NewGoalScreen() {
  const { id, mode } = useLocalSearchParams<{ id?: string; mode?: string }>();
  return <MonthView>{(snapshot) => (
    <GoalForm key={`${mode ?? 'new'}/${id ?? ''}`} id={id} mode={mode} snapshot={snapshot} />
  )}</MonthView>;
}
function GoalForm({ snapshot, id, mode }: { snapshot: Snapshot; id?: string; mode?: string }) {
  const item = snapshot.finance.goals.find((g) => g.goalId === Number(id));
  const editing = !!item && mode === 'edit';
  const funding = !!item && mode === 'deposit';
  const { pending, error, run } = useFormTask(snapshot.home.version);
  const data = {
    today: todayKey(), spare: Math.max(0, snapshot.home.summary!.available),
    defaultName: item?.name ?? '', defaultCategory: item ? goalLabels[item.category] : GOAL_CATEGORIES[0],
    defaultTarget: item?.targetAmount ?? '', defaultFromSpare: '', defaultDate: item?.targetDate ?? null,
    defaultSelectedCuts: [], cutOptions: savingsData(snapshot).tips,
  };
  const [name, setName] = useState(data.defaultName);
  const [category, setCategory] = useState<GoalCategory>(data.defaultCategory);
  /** 숫자만 담는다 (콤마·"원" 없이) */
  const [targetDigits, setTargetDigits] = useState(String(data.defaultTarget));
  const [spareDigits, setSpareDigits] = useState(String(data.defaultFromSpare));
  const [targetDate, setTargetDate] = useState<string | null>(data.defaultDate);
  const [selectedCuts, setSelectedCuts] = useState<string[]>(data.defaultSelectedCuts);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const target = Number(targetDigits || 0);
  const fromSpare = Number(spareDigits || 0);
  const cuts = data.cutOptions.filter((o) => selectedCuts.includes(o.id));
  const nums = newGoalNumbers({
    target: Math.max(0, target - (item?.savedAmount ?? 0)),
    fromSpare,
    cutTotal: cuts.reduce((s, c) => s + c.amount, 0),
    targetDate,
    today: data.today,
    spare: data.spare,
  });
  const overSpare = fromSpare > data.spare;
  const canSubmit = name.trim().length > 0 && target > 0 && !overSpare && (!funding || nums.contribute > 0);

  const targetText = targetDigits ? won(target) : '';
  const spareText = spareDigits ? won(fromSpare) : '';

  const toggleCut = (id: string) =>
    setSelectedCuts((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const submit = () => void run(async () => {
    if (id && (!item || (!editing && !funding))) throw new Error('목표를 다시 선택해 주세요.');
    if (cuts.length !== selectedCuts.length) {
      setSelectedCuts(cuts.map((cut) => cut.id));
      throw new Error('적용할 수 없는 절감 방안을 제외했어요. 금액을 확인하고 다시 저장해 주세요.');
    }
    const input = { name: name.trim(), category: goalCode(category), targetAmount: target, targetDate };
    const funds = { fromSpare, cuts: cuts.map((c) => ({ category: c.category, amount: c.amount, tipId: c.id })) };
    const result = await save(snapshot, (api, v) => item
      ? editing ? api.updateGoal(v, item.goalId, input) : api.deposit(v, item.goalId, funds)
      : api.createGoal(v, { ...input, ...funds }));
    if (router.canDismiss()) router.dismissAll();
    router.navigate({ pathname: '/goals', params: {
      goal: String(result.targetId), nonce: String(Date.now()), created: item ? undefined : String(result.targetId),
    } });
  });
  const remove = () => void run(async () => {
    if (item && await choose(item.name + ' 목표를 삭제할까요?', ['삭제']) === 0) {
      await save(snapshot, (api, v) => api.deleteGoal(v, item.goalId));
      router.back();
    }
  });

  const dateHint =
    nums.months == null
      ? null
      : nums.monthly === 0
        ? `목표일까지 약 ${nums.months}개월 · 이번 달에 목표 금액을 모두 채워요`
        : `목표일까지 약 ${nums.months}개월 · 매달 ${won(nums.monthly ?? 0)}씩 모으면 달성해요`;

  return (
    <View style={styles.screen}>
      <ScreenHeader title={editing ? '목표 수정' : funding ? '추가 적립' : '새 목표 추가'} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.description}>
            모으고 싶은 목표를 등록하면 남은 여유 금액과 추가 수입을 연결해 달성률을 계산해 드려요.
          </Text>

          <Field label="목표 이름">
            <TextInput
              editable={!funding}
              value={name}
              onChangeText={setName}
              placeholder="목표 이름을 입력해 주세요"
              placeholderTextColor={Colors.textSecondary}
              style={styles.input}
              returnKeyType="done"
            />
          </Field>

          <Field label="카테고리">
            <View style={styles.chips}>
              {GOAL_CATEGORIES.map((c) => {
                const on = c === category;
                return (
                  <Pressable
                    key={c}
                    disabled={funding}
                    onPress={() => setCategory(c)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{c}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Field>

          <Field label="목표 금액">
            <TextInput
              editable={!funding}
              value={targetText}
              onChangeText={(t) => setTargetDigits(nextDigits(t, targetText, targetDigits))}
              keyboardType="number-pad"
              placeholder="0원"
              placeholderTextColor={Colors.textSecondary}
              style={[styles.input, styles.bigAmountInput]}
            />
          </Field>

          <Field
            label="여유 금액에서 쓸 금액"
            right={<Text style={styles.spareBadge}>이번 달 여유 {won(data.spare)}</Text>}>
            <TextInput
              editable={!editing}
              value={spareText}
              onChangeText={(t) => setSpareDigits(nextDigits(t, spareText, spareDigits))}
              keyboardType="number-pad"
              placeholder="0원"
              placeholderTextColor={Colors.textSecondary}
              style={[styles.input, overSpare && styles.inputError]}
            />
            {overSpare ? (
              <Text style={[styles.hint, styles.hintError]}>여유 금액보다 많이 넣을 수 없어요</Text>
            ) : (
              <Text style={styles.hint}>남은 여유 금액 {won(data.spare)} 중 이 목표에 바로 배분할 금액이에요</Text>
            )}
          </Field>

          <Field label="목표 날짜 (선택)">
            <Pressable
              disabled={funding}
              onPress={() => setDatePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={targetDate ? `목표 날짜 ${formatDotDate(targetDate)}, 변경` : '목표 날짜 선택'}
              style={({ pressed }) => [styles.input, styles.dateBox, pressed && styles.pressed]}>
              <Text style={[styles.dateText, !targetDate && styles.datePlaceholder]} numberOfLines={1}>
                {targetDate ? formatDotDate(targetDate) : '날짜를 선택해 주세요'}
              </Text>
              <Icon name={{ ios: 'calendar', android: 'calendar_today' }} size={20} color={Colors.iconMuted} />
            </Pressable>
            {dateHint && <Text style={styles.hint}>{dateHint}</Text>}
          </Field>

          <View style={styles.field}>
            <View>
              <Text style={styles.label}>{editing ? '목표 관리' : '절감 방안 함께 고르기 (선택)'}</Text>
              <Text style={styles.subLabel} onPress={editing ? remove : undefined}>{editing ? '목표 삭제' : '줄인 지출만큼 목표에 더 보탤 수 있어요'}</Text>
            </View>
            <View style={styles.cuts}>
              {!editing && data.cutOptions.map((o) => (
                <CheckCard
                  key={o.id}
                  checked={selectedCuts.includes(o.id)}
                  title={o.title}
                  description={o.description}
                  amountText={`+${formatNumber(o.amount)}`}
                  onPress={() => !editing && toggleCut(o.id)}
                />
              ))}
            </View>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>추가하면 이렇게 계산돼요</Text>
            <View style={styles.summaryRows}>
              <SummaryRow label="이번 달 목표에 넣는 돈" value={won(nums.contribute)} blue />
              <SummaryRow label="목표까지 남은 금액" value={won(nums.remaining)} />
              <SummaryRow label="남은 여유 금액" value={won(nums.spareLeft)} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomBar>
        <Notice text={error} />
        <PrimaryButton label={editing ? '목표 수정' : funding ? '적립하기' : '새 목표 추가하기'} onPress={submit} disabled={!canSubmit || pending} />
      </BottomBar>

      <DatePickerSheet
        visible={datePickerOpen}
        value={targetDate ?? ''}
        minDate={tomorrow(data.today)}
        onClose={() => setDatePickerOpen(false)}
        onSelect={(key) => {
          setTargetDate(key);
          setDatePickerOpen(false);
        }}
        onClear={() => {
          setTargetDate(null);
          setDatePickerOpen(false);
        }}
      />
    </View>
  );
}

function Field({ label, right, children }: { label: string; right?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

function SummaryRow({ label, value, blue }: { label: string; value: string; blue?: boolean }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, blue && styles.blueText]}>{value}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// styles (기준: iPhone 16, 393pt)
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
    // 마지막 카드가 하단 버튼에 붙지 않도록
    paddingBottom: 24,
  },
  description: {
    fontSize: 14,
    lineHeight: 19,
    color: Colors.textSecondary,
  },

  field: {
    marginTop: 28,
    gap: 10,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  subLabel: {
    marginTop: 6,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  spareBadge: {
    fontSize: 13,
    color: Colors.primary,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  bigAmountInput: {
    height: 64,
    fontSize: 28,
    fontWeight: '800',
  },
  hint: {
    marginTop: -2,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  hintError: {
    color: Colors.danger,
  },
  dateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  datePlaceholder: {
    color: Colors.textSecondary,
  },

  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    height: 42,
    paddingHorizontal: 18,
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
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  chipTextOn: {
    color: Colors.surface,
  },

  cuts: {
    marginTop: 2,
    gap: 10,
  },

  summaryCard: {
    marginTop: 20,
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: 20,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  summaryRows: {
    marginTop: 14,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryLabel: {
    flexShrink: 1,
    fontSize: 15,
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  blueText: {
    color: Colors.primary,
  },
  pressed: {
    opacity: 0.7,
  },
});
