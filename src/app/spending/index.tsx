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
import { BottomBar, PrimaryButton, SCREEN_PADDING, ScreenHeader } from '@/components/schedule/parts';
import { EventSheet } from '@/components/spending/event-sheet';
import { Colors } from '@/constants/colors';
import { MOCK_HOME, type CategoryKey } from '@/data/mock';
import { MOCK_SPENDING_FORM, type SpendingParams } from '@/data/spending-mock';
import { formatNumber, won } from '@/utils/format';

const data = MOCK_SPENDING_FORM;
const categories = MOCK_HOME.plan.categories;

export default function NewSpendingScreen() {
  /** 숫자만 담는다 (콤마·"원" 없이) */
  const [amountDigits, setAmountDigits] = useState(String(data.defaultAmount));
  const [category, setCategory] = useState<CategoryKey>(data.defaultCategory);
  const [name, setName] = useState(data.defaultName);
  const [date, setDate] = useState(data.today);
  const [linkedEventId, setLinkedEventId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const amount = Number(amountDigits || 0);
  const canSave = amountDigits.length > 0 && name.trim().length > 0;

  const amountText = amountDigits ? won(Number(amountDigits)) : '';
  const onChangeAmount = (text: string) => {
    let digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    // 지우기로 "원"만 지워진 경우 → 숫자 한 자리를 지운 것으로 처리
    if (text.length < amountText.length && digits === amountDigits) digits = digits.slice(0, -1);
    setAmountDigits(digits.slice(0, 12));
  };

  const linkedEvent = data.events.find((e) => e.id === linkedEventId);
  const budget = categories.find((c) => c.key === category);

  const save = () => {
    const params: SpendingParams = {
      amount: amountDigits,
      name: name.trim(),
      category,
      date,
      eventId: linkedEventId ?? '',
    };
    // TODO: 백엔드 응답에 따라 분기 (지금은 항상 예산 초과 화면)
    router.push({ pathname: '/spending/over-budget', params });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="추가 지출" />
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
              {data.categoryOrder.map((key) => {
                const c = categories.find((x) => x.key === key);
                if (!c) return null;
                const on = key === category;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setCategory(key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.shortName}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Field>

          <Field label="내용">
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="어디에 썼나요?"
              placeholderTextColor={Colors.textSecondary}
              style={styles.input}
              returnKeyType="next"
            />
          </Field>

          <Field label="날짜">
            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder={data.today}
              placeholderTextColor={Colors.textSecondary}
              style={styles.input}
            />
          </Field>

          <Field label="연결할 일정 (선택)">
            <Pressable
              onPress={() => setSheetOpen(true)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.input, styles.select, pressed && styles.pressed]}>
              <Text style={styles.selectText} numberOfLines={1}>
                {linkedEvent ? `${linkedEvent.title} · ${linkedEvent.shortDate}` : '일정 선택 안 함'}
              </Text>
              <Icon name={{ ios: 'chevron.down', android: 'keyboard_arrow_down' }} size={18} color={Colors.text} />
            </Pressable>
            <Text style={styles.helper}>일정에 연결하면 예상 지출과 실제 지출을 비교해 드려요</Text>
          </Field>

          {budget && (
            <View style={styles.budgetBox}>
              <Text style={styles.budgetText}>
                {budget.shortName} 남은 예산{' '}
                <Text style={styles.bold}>{won(budget.planned - budget.spent)}</Text>
                <Text style={styles.muted}>
                  {' '}
                  (계획 {formatNumber(budget.planned)} 중 {formatNumber(budget.spent)} 사용)
                </Text>
              </Text>
            </View>
          )}
        </ScrollView>

        <BottomBar>
          <PrimaryButton label="저장" onPress={save} disabled={!canSave} />
        </BottomBar>
      </KeyboardAvoidingView>

      <EventSheet
        visible={sheetOpen}
        linkedEventId={linkedEventId}
        amount={amount}
        onClose={() => setSheetOpen(false)}
        onConfirm={(id) => {
          setLinkedEventId(id);
          setSheetOpen(false);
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
  budgetBox: {
    marginTop: 24,
    backgroundColor: Colors.card,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  budgetText: {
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
