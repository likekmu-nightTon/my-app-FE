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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { DatePickerSheet } from '@/components/schedule/date-picker-sheet';
import { PrimaryButton, RadioCard, SCREEN_PADDING, ScreenHeader } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { TODAY } from '@/data/calendar-mock';
import {
  MOCK_SCHEDULE_FORM,
  SCHEDULE_CATEGORIES,
  type ScheduleCategory,
  timeOf,
  type ScheduleResultParams,
} from '@/data/schedule-mock';
import { formatDotDate, parseDotDate } from '@/utils/date';
import { formatNumber } from '@/utils/format';

const data = MOCK_SCHEDULE_FORM;
const firstEvent = data.events[0];

export default function AddScheduleScreen() {
  const insets = useSafeAreaInsets();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(firstEvent.id);
  const [name, setName] = useState(firstEvent.title);
  const [date, setDate] = useState(firstEvent.date);
  const [category, setCategory] = useState<ScheduleCategory>(data.defaultCategory);
  /** 숫자만 담는다 (콤마·"원" 없이) */
  const [amountDigits, setAmountDigits] = useState(String(data.defaultAmount));
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const canSubmit = name.trim().length > 0 && amountDigits.length > 0;

  const selectEvent = (id: string) => {
    const event = data.events.find((e) => e.id === id);
    if (!event) return;
    setSelectedEventId(id);
    setName(event.title);
    setDate(event.date);
  };

  const clearForManualInput = () => {
    setSelectedEventId(null);
    setName('');
    setDate('');
    setAmountDigits('');
  };

  const amountText = amountDigits ? `${formatNumber(Number(amountDigits))}원` : '';
  const onChangeAmount = (text: string) => {
    let digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    // 지우기로 "원"만 지워진 경우 → 숫자 한 자리를 지운 것으로 처리
    if (text.length < amountText.length && digits === amountDigits) digits = digits.slice(0, -1);
    setAmountDigits(digits.slice(0, 12));
  };

  const selectedEvent = data.events.find((e) => e.id === selectedEventId);
  const params = (amount: string): ScheduleResultParams => ({
    name: name.trim(),
    date,
    time: selectedEvent ? timeOf(selectedEvent.when) : '',
    category,
    amount,
  });

  // TODO: 백엔드 응답으로 A/B 분기
  const checkSpending = () => {
    router.push({ pathname: '/schedule/result-a', params: params(amountDigits) });
  };

  // TODO: 백엔드 응답으로 A/B 분기 (와이어프레임용 고정 이동)
  const showOverBudgetCase = () => {
    router.push({ pathname: '/schedule/result-b', params: params(String(data.overBudgetSampleAmount)) });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="추가 일정" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          {/* 캘린더에서 가져온 일정 */}
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <Text style={styles.calendarTitle}>캘린더에서 가져온 일정</Text>
              <Text style={styles.calendarSource}>{data.calendarSource}</Text>
            </View>
            {data.events.map((event) => (
              <RadioCard
                key={event.id}
                selected={selectedEventId === event.id}
                title={event.title}
                description={event.when}
                onPress={() => selectEvent(event.id)}
              />
            ))}
            <Pressable
              onPress={clearForManualInput}
              accessibilityRole="button"
              style={({ pressed }) => [styles.manualAdd, pressed && styles.pressed]}>
              <Text style={styles.manualAddText}>+ 일정 직접 추가</Text>
            </Pressable>
          </View>

          <Field label="일정 이름">
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="일정 이름을 입력해 주세요"
              placeholderTextColor={Colors.textSecondary}
              style={styles.input}
              returnKeyType="next"
            />
          </Field>

          <Field label="날짜">
            <Pressable
              onPress={() => setDatePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={date ? `날짜 ${date}, 변경` : '날짜 선택'}
              style={({ pressed }) => [styles.input, styles.dateBox, pressed && styles.pressed]}>
              <Text style={[styles.dateText, !date && styles.datePlaceholder]} numberOfLines={1}>
                {date || '2026. 12. 22 (화)'}
              </Text>
              <Icon name={{ ios: 'calendar', android: 'calendar_today' }} size={18} color={Colors.iconMuted} />
            </Pressable>
          </Field>

          <Field label="카테고리">
            <View style={styles.chips}>
              {SCHEDULE_CATEGORIES.map((c) => {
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

          <Field label="이 일정에서 쓸 예상 금액">
            <TextInput
              value={amountText}
              onChangeText={onChangeAmount}
              keyboardType="number-pad"
              placeholder="0원"
              placeholderTextColor={Colors.textSecondary}
              style={[styles.input, styles.amountInput]}
            />
          </Field>

          <View style={styles.submit}>
            <PrimaryButton label="지출 적정성 확인하기" onPress={checkSpending} disabled={!canSubmit} />
          </View>

          <Pressable onPress={showOverBudgetCase} hitSlop={8} accessibilityRole="link" style={styles.wireLink}>
            <Text style={styles.wireLinkText}>
              와이어프레임: 예산 초과 케이스 보기 (예상 {formatNumber(data.overBudgetSampleAmount)}원)
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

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
  },

  calendarCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  calendarTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  calendarSource: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  manualAdd: {
    height: 50,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.dashed,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualAddText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.iconMuted,
  },

  field: {
    marginTop: 28,
    gap: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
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
  amountInput: {
    height: 56,
    fontSize: 26,
    fontWeight: '800',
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

  submit: {
    marginTop: 28,
  },
  wireLink: {
    marginTop: 18,
    alignSelf: 'center',
  },
  wireLinkText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.7,
  },
});
