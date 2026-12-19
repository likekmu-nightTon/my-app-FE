import { router } from 'expo-router';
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
import { GoalSheet } from '@/components/income/goal-sheet';
import { DatePickerSheet } from '@/components/schedule/date-picker-sheet';
import { BottomBar, PrimaryButton, SCREEN_PADDING, ScreenHeader } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { TODAY } from '@/data/calendar-mock';
import {
  findIncomeGoal,
  INCOME_CATEGORIES,
  MOCK_INCOME_FORM,
  type IncomeCategory,
  type IncomeResultParams,
} from '@/data/income-mock';
import { formatDotDate, parseDotDate } from '@/utils/date';
import { formatNumber, won } from '@/utils/format';

const data = MOCK_INCOME_FORM;

// ---------------------------------------------------------------------------
// [입력] 추가 수입
// ---------------------------------------------------------------------------
export default function AddIncomeScreen() {
  /** 숫자만 담는다 (콤마·"원" 없이) */
  const [amountDigits, setAmountDigits] = useState(String(data.defaultAmount));
  const [category, setCategory] = useState<IncomeCategory>(data.defaultCategory);
  const [name, setName] = useState(data.defaultName);
  const [date, setDate] = useState(data.defaultDate);
  const [goalId, setGoalId] = useState<string | null>(null);
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const amount = Number(amountDigits || 0);
  const canSave = amount > 0 && name.trim().length > 0;
  const goal = findIncomeGoal(goalId);

  const amountText = amountDigits ? won(Number(amountDigits)) : '';
  const onChangeAmount = (text: string) => {
    let digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    // 지우기로 "원"만 지워진 경우 → 숫자 한 자리를 지운 것으로 처리
    if (text.length < amountText.length && digits === amountDigits) digits = digits.slice(0, -1);
    setAmountDigits(digits.slice(0, 12));
  };

  const save = () => {
    const params: IncomeResultParams = {
      amount: String(amount),
      category,
      name: name.trim(),
      date,
      goalId: goalId ?? '',
    };
    // TODO: 백엔드 저장
    router.push({ pathname: '/income/result', params });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="추가 수입" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.label}>금액</Text>
          <TextInput
            value={amountText}
            onChangeText={onChangeAmount}
            keyboardType="number-pad"
            placeholder="0원"
            placeholderTextColor={Colors.textSecondary}
            style={styles.amountInput}
          />
          <View style={styles.underline} />

          <Field label="카테고리">
            <View style={styles.chips}>
              {INCOME_CATEGORIES.map((c) => {
                const on = c === category;
                return (
                  <Pressable
                    key={c}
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

          <Field label="내용">
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="어떤 수입인가요?"
              placeholderTextColor={Colors.textSecondary}
              style={styles.input}
              returnKeyType="done"
            />
          </Field>

          <Field label="날짜">
            <Pressable
              onPress={() => setDatePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={date ? `날짜 ${date}, 변경` : '날짜 선택'}
              style={({ pressed }) => [styles.input, styles.select, pressed && styles.pressed]}>
              <Text style={[styles.selectText, !date && styles.muted]} numberOfLines={1}>
                {date || data.defaultDate}
              </Text>
              <Icon name={{ ios: 'calendar', android: 'calendar_today' }} size={18} color={Colors.iconMuted} />
            </Pressable>
          </Field>

          <Field label="연결할 목표 (선택)">
            <Pressable
              onPress={() => setGoalSheetOpen(true)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.input, styles.select, pressed && styles.pressed]}>
              <Text style={styles.selectText} numberOfLines={1}>
                {goal ? goal.title : '목표 선택 안 함'}
              </Text>
              <Icon name={{ ios: 'chevron.down', android: 'keyboard_arrow_down' }} size={18} color={Colors.text} />
            </Pressable>
            <Text style={styles.helper}>목표에 연결하면 추가 수입을 저축 계획에 바로 반영해 드려요</Text>
          </Field>

          <View style={styles.incomeBox}>
            <Text style={styles.incomeText}>
              이번 달 총수입 <Text style={styles.bold}>{won(data.monthlyIncome + amount)}</Text>
              {'\n'}
              <Text style={styles.muted}>
                (기존 {formatNumber(data.monthlyIncome)} + {formatNumber(amount)})
              </Text>
            </Text>
          </View>
        </ScrollView>

        <BottomBar>
          <PrimaryButton label="저장" onPress={save} disabled={!canSave} />
        </BottomBar>
      </KeyboardAvoidingView>

      <GoalSheet
        visible={goalSheetOpen}
        linkedGoalId={goalId}
        amount={amount}
        onClose={() => setGoalSheetOpen(false)}
        onConfirm={(id) => {
          setGoalId(id);
          setGoalSheetOpen(false);
        }}
      />

      <DatePickerSheet
        visible={datePickerOpen}
        value={parseDotDate(date) ?? TODAY}
        onClose={() => setDatePickerOpen(false)}
        onSelect={(key) => {
          setDate(formatDotDate(key));
          setDatePickerOpen(false);
        }}
      />
    </View>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

// 추가 지출 화면(spending/index.tsx)과 같은 값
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
    paddingTop: 16,
    paddingBottom: 24,
  },
  field: {
    marginTop: 28,
    gap: 10,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  amountInput: {
    marginTop: 10,
    paddingVertical: 4,
    paddingHorizontal: 0,
    fontSize: 40,
    fontWeight: '800',
    color: Colors.text,
  },
  underline: {
    marginTop: 8,
    height: 1,
    backgroundColor: Colors.border,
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
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  selectText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  helper: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  incomeBox: {
    marginTop: 24,
    backgroundColor: Colors.card,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  incomeText: {
    fontSize: 15,
    lineHeight: 21,
    color: Colors.text,
  },
  bold: {
    fontWeight: '800',
  },
  muted: {
    color: Colors.textSecondary,
  },
  pressed: {
    opacity: 0.7,
  },
});
