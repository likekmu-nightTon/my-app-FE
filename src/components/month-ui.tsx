import { router } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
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

import { Colors as C } from '@/constants/colors';
import { loadMonth, messageFor, useMonth, type Snapshot } from '@/data/month-store';
import { formatDotDate } from '@/utils/date';
import { formatNumber } from '@/utils/format';
import { DatePickerSheet } from './schedule/date-picker-sheet';
import { PrimaryButton, ScreenHeader } from './schedule/parts';

export function useTask() {
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function run(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setPending(false);
      lock.current = false;
    }
  }
  return { pending, error, run };
}

// 앱 복귀 시 저장 요청보다 먼저 월 데이터가 갱신돼도 편집 중인 값이 오래됐음을 알린다.
export function useFormTask(version: number) {
  const [initialVersion] = useState(version);
  const task = useTask();
  const changed = initialVersion !== version && !task.pending;
  return { ...task, error: task.error || (changed ? '계획이 변경됐어요. 입력한 내용을 확인한 뒤 저장해 주세요.' : '') };
}

export function Notice({ text }: { text?: string | null }) {
  return text ? (
    <Text accessibilityRole="alert" style={ui.error}>
      {text}
    </Text>
  ) : null;
}

export function Action({
  label,
  onPress,
  danger = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        ui.action,
        danger && { backgroundColor: C.dangerSoft },
        (pressed || disabled) && { opacity: 0.5 },
      ]}>
      <Text style={[ui.actionText, danger && { color: C.danger }]}>{label}</Text>
    </Pressable>
  );
}

export function Page({
  title,
  children,
  tab = false,
  right,
}: {
  title: string;
  children: ReactNode;
  tab?: boolean;
  right?: ReactNode;
}) {
  const inset = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={ui.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {tab ? (
        <View style={[ui.row, { paddingHorizontal: 20, paddingTop: inset.top + 12, paddingBottom: 14 }]}>
          <Text style={ui.heading}>{title}</Text>
          {right}
        </View>
      ) : (
        <ScreenHeader title={title} />
      )}
      <ScrollView
        contentContainerStyle={[ui.content, { paddingBottom: tab ? 64 : 32 + inset.bottom }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function MonthView({
  children,
  allowEmpty = false,
  tab = false,
}: {
  children: (data: Snapshot) => ReactNode;
  allowEmpty?: boolean;
  tab?: boolean;
}) {
  const { data, loading, error, month } = useMonth();
  if (!data)
    return (
      <Page tab={tab} title={month}>
        {error ? (
          <>
            <Notice text={error} />
            <Action label="다시 불러오기" onPress={() => void loadMonth()} />
          </>
        ) : (
          <ActivityIndicator size="large" color={C.primary} />
        )}
      </Page>
    );
  if (!allowEmpty && data.home.plan === null)
    return (
      <Page tab={tab} title={month}>
        <Text style={ui.title}>먼저 이번 달 지출 계획을 만들어 주세요.</Text>
        <PrimaryButton label="지출 계획 세우기" onPress={() => router.push('/plan')} />
      </Page>
    );
  return (
    <View key={month} style={ui.page}>
      {error ? (
        <View style={ui.banner}>
          <Notice text={error} />
          <Action label="새로고침" onPress={() => void loadMonth()} />
        </View>
      ) : null}
      {loading && <ActivityIndicator style={ui.spinner} color={C.primary} />}
      {children(data)}
    </View>
  );
}

export function Amount({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <View style={ui.gap}>
      <Text style={ui.label}>{label}</Text>
      <View style={[ui.input, ui.row]}>
        <TextInput
          accessibilityLabel={label}
          style={ui.money}
          editable={!disabled}
          keyboardType="number-pad"
          placeholder="0"
          placeholderTextColor={C.textSecondary}
          selectTextOnFocus
          value={value === null ? '' : formatNumber(value)}
          onChangeText={(s) => {
            const digits = s.replace(/[^0-9]/g, '');
            if (digits.length <= 13) onChange(Number(digits));
          }}
        />
        <Text style={ui.label}>원</Text>
      </View>
    </View>
  );
}

export function DateField({
  label = '날짜',
  value,
  onChange,
  disabled = false,
}: {
  label?: string;
  value: string;
  onChange: (date: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={ui.gap}>
      <Text style={ui.label}>{label}</Text>
      <Pressable accessibilityRole="button" style={ui.input} onPress={() => setOpen(true)} disabled={disabled}>
        <Text style={ui.body}>{value ? formatDotDate(value) : '기한 없음'}</Text>
      </Pressable>
      <DatePickerSheet
        visible={open}
        value={value}
        onClose={() => setOpen(false)}
        onSelect={(d) => {
          setOpen(false);
          onChange(d);
        }}
      />
    </View>
  );
}

export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.surface },
  content: { paddingHorizontal: 20, gap: 18, paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  gap: { gap: 9 },
  heading: { fontSize: 23, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  title: { fontSize: 18, fontWeight: '800', color: C.text, letterSpacing: -0.4 },
  body: { fontSize: 16, fontWeight: '500', color: C.text },
  label: { fontSize: 15, fontWeight: '700', color: C.text },
  error: { fontSize: 15, lineHeight: 22, color: C.danger, fontWeight: '600' },
  banner: { paddingTop: 45, paddingHorizontal: 20, gap: 6 },
  spinner: { position: 'absolute', top: 4, left: '50%', zIndex: 2 },
  action: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: C.primarySoft,
    borderRadius: 13,
    alignItems: 'center',
  },
  actionText: { color: C.primary, fontWeight: '700', fontSize: 15 },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.inputBorder,
    paddingHorizontal: 15,
    minHeight: 50,
    fontSize: 16,
    color: C.text,
    backgroundColor: C.surface,
    justifyContent: 'center',
  },
  money: { fontSize: 17, fontWeight: '700', color: C.text, flex: 1, paddingVertical: 11 },
  chip: { paddingHorizontal: 13, paddingVertical: 11, borderRadius: 22, backgroundColor: C.card },
  active: { backgroundColor: C.primary },
  white: { color: C.surface },
});
