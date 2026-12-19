import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { DatePickerSheet } from '@/components/schedule/date-picker-sheet';
import { PrimaryButton, RadioCard, SCREEN_PADDING, ScreenHeader } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MonthView, Notice, useTask } from '@/components/month-ui';
import { calendarToken } from '@/utils/google';
import { eventLabels } from '@/utils/category';
import type { Candidate } from '@/types/finance';
import { apiFor, loadMonth, requestPreview, type Snapshot } from '@/data/month-store';
import { setReview } from '@/data/review-store';
import type { Change, EventCategory } from '@/types/api';
import { formatDotDate, parseDotDate, defaultDay } from '@/utils/date';
import { formatNumber } from '@/utils/format';

const SCHEDULE_CATEGORIES: EventCategory[] = ['SOCIAL', 'FOOD', 'HOBBY', 'SHOPPING', 'OTHER'];
export default function AddScheduleScreen() {
  return <MonthView>{(snapshot) => <Form snapshot={snapshot} />}</MonthView>;
}
function Form({ snapshot }: { snapshot: Snapshot }) {
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const [base, setBase] = useState(snapshot);
  const TODAY = defaultDay(base.month);
  const [candidates, setCandidates] = useState<Candidate[]>();
  const [importing, setImporting] = useState<Candidate>();
  const data = {
    calendarSource: candidates ? 'Google · ' + candidates.length + '개' : 'Google 캘린더 연결',
    events: base.events.map((e) => ({
      ...e,
      id: String(e.eventId),
      date: formatDotDate(e.date),
      when: formatDotDate(e.date) + (e.startTime ? ' · ' + e.startTime : '') + (e.actualAmount === null ? '' : ' · 정산 완료'),
    })),
  };
  const firstEvent = data.events.find((e) => e.id === params.id);
  const { pending, error, run } = useTask();
  const stale = snapshot.home.version !== base.home.version;

  const insets = useSafeAreaInsets();
  const [selectedEventId, setSelectedEventId] = useState<string | null>(params.id ?? null);
  const [name, setName] = useState(firstEvent?.title ?? '');
  const [date, setDate] = useState(firstEvent?.date ?? formatDotDate(params.date ?? TODAY));
  const [category, setCategory] = useState<EventCategory | undefined>(firstEvent ? firstEvent.category : 'SOCIAL');
  /** 숫자만 담는다 (콤마·"원" 없이) */
  const [amountDigits, setAmountDigits] = useState(String(firstEvent?.expectedAmount ?? ''));
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const [time, setTime] = useState(firstEvent?.startTime ?? '');
  const [editingTime, setEditingTime] = useState(false);
  const canSubmit = name.trim().length > 0;
  const connect = () => void run(async () => {
    const api = apiFor(base.month);
    const token = await calendarToken();
    const fresh = new Map<string, Candidate>();
    let next: string | undefined;
    const visited = new Set<string>();
    do {
      const page = await api.calendar(token, next);
      if (page.version !== base.home.version) {
        await loadMonth(base.month);
        throw new Error('월 계획이 바뀌었어요. 최신 일정을 확인해 주세요.');
      }
      for (const row of page.items) if (!row.alreadyImported) fresh.set(row.googleEventId, row);
      next = page.nextPageToken ?? undefined;
      if (next && visited.has(next)) throw new Error('일정 목록을 다시 요청해 주세요.');
      if (next) visited.add(next);
    } while (next);
    setCandidates(Array.from(fresh.values()));
  });
  const selectCandidate = (candidate: Candidate) => {
    setImporting(candidate);
    setSelectedEventId(null);
    setName(candidate.title);
    setDate(formatDotDate(candidate.date));
    setTime(candidate.startTime ?? '');
    setCategory('SOCIAL');
    setAmountDigits('');
  };

  const selectEvent = (id: string) => {
    const event = data.events.find((e) => e.id === id);
    if (!event) return;
    setImporting(undefined);
    setSelectedEventId(id);
    setCategory(event.category);
    setTime(event.startTime ?? '');
    setName(event.title);
    setDate(event.date);
    setAmountDigits(String(event.expectedAmount ?? ''));
  };

  const clearForManualInput = () => {
    setImporting(undefined);
    setTime('');
    setCategory('SOCIAL');
    setSelectedEventId(null);
    setName('');
    setDate(formatDotDate(TODAY));
    setAmountDigits('');
  };

  const amountText = amountDigits ? `${formatNumber(Number(amountDigits))}원` : '';
  const onChangeAmount = (text: string) => {
    let digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    // 지우기로 "원"만 지워진 경우 → 숫자 한 자리를 지운 것으로 처리
    if (text.length < amountText.length && digits === amountDigits) digits = digits.slice(0, -1);
    if (digits.length <= 13) setAmountDigits(digits);
  };

  const selectedEvent = data.events.find((e) => e.id === selectedEventId);
  const checkSpending = (remove = false) =>
    void run(async () => {
      if (stale) {
        const latest = snapshot.events.find((event) => String(event.eventId) === selectedEventId);
        if (latest) {
          setName(latest.title);
          setDate(formatDotDate(latest.date));
          setAmountDigits(String(latest.expectedAmount ?? ''));
          setCategory(latest.category);
          setTime(latest.startTime ?? '');
        }
        setCandidates(undefined);
        setImporting(undefined);
        setBase(snapshot);
        return;
      }
      if (selectedEventId && !selectedEvent) throw new Error('삭제된 일정이에요. 캘린더를 확인해 주세요.');
      const key = parseDotDate(date);
      if (!remove && (!key || !key.startsWith(base.month + '-'))) {
        throw new Error('선택한 월 안의 날짜를 지정해 주세요.');
      }
      if (!remove && time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
        throw new Error('날짜를 길게 눌러 시간을 HH:mm 형식으로 입력하거나 지워 주세요.');
      const input = {
        category, startTime: time || null, googleEventId: importing?.googleEventId ?? selectedEvent?.googleEventId,
        date: key ?? TODAY,
        title: name.trim(),
        expectedAmount: selectedEvent?.status === 'SETTLED' ? selectedEvent.expectedAmount : amountDigits ? Number(amountDigits) : null,
      };
      const change: Change = selectedEvent
        ? remove
          ? { action: 'DELETE', eventId: selectedEvent.eventId }
          : { action: 'UPDATE', eventId: selectedEvent.eventId, ...input }
        : { action: 'CREATE', ...input };
      const preview = await requestPreview(base, (api, v) => api.previewEvent(v, change));
      setReview({ base, change, preview, category: category ? eventLabels[category] : '미분류' });
      router.push(
        remove || selectedEvent?.status === 'SETTLED' || preview.status !== 'OVER_BUDGET'
          ? '/schedule/result-a'
          : '/schedule/result-b'
      );
    });

  return (
    <View style={styles.screen} pointerEvents={pending ? 'none' : 'auto'}>
      <ScreenHeader title={selectedEvent ? '일정 수정' : '추가 일정'} />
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
              <Text style={styles.calendarSource} accessibilityRole="button" onPress={connect}>{data.calendarSource}</Text>
            </View>
            {candidates?.map((event) => (
              <RadioCard key={event.googleEventId} title={event.title}
                description={[formatDotDate(event.date), event.startTime].filter(Boolean).join(' · ')}
                selected={importing?.googleEventId === event.googleEventId} onPress={() => selectCandidate(event)} />
            ))}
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
              accessibilityLabel="일정 이름"
              value={name}
              onChangeText={setName}
              placeholder="일정 이름을 입력해 주세요"
              placeholderTextColor={Colors.textSecondary}
              style={styles.input}
              returnKeyType="next"
            />
          </Field>

          <Field label={editingTime ? '시간 (HH:mm)' : '날짜'}>
            {editingTime ? (
              <TextInput style={[styles.input, styles.dateBox]} value={time} autoFocus placeholder="HH:mm"
                keyboardType="number-pad" maxLength={5} onBlur={() => setEditingTime(false)}
                onChangeText={(text) => {
                  const digits = text.replace(/\D/g, '').slice(0, 4);
                  setTime(digits.length > 2 ? digits.slice(0, 2) + ':' + digits.slice(2) : digits);
                }} />
            ) : <Pressable
              onLongPress={() => setEditingTime(true)}
              accessibilityHint="길게 눌러 시간 입력"
              onPress={() => setDatePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={date ? `날짜 ${date}, 변경` : '날짜 선택'}
              style={({ pressed }) => [styles.input, styles.dateBox, pressed && styles.pressed]}>
              <Text style={[styles.dateText, !date && styles.datePlaceholder]} numberOfLines={1}>
                {date}{time ? ' · ' + time : ''}
              </Text>
              <Icon name={{ ios: 'calendar', android: 'calendar_today' }} size={18} color={Colors.iconMuted} />
            </Pressable>}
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
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{eventLabels[c]}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Field>

          <Field label="이 일정에서 쓸 예상 금액">
            <TextInput
              editable={selectedEvent?.status !== 'SETTLED'}
              accessibilityLabel="예상 금액"
              value={amountText}
              onChangeText={onChangeAmount}
              keyboardType="number-pad"
              placeholder="0원"
              placeholderTextColor={Colors.textSecondary}
              style={[styles.input, styles.amountInput]}
            />
          </Field>

          <View style={styles.submit}>
            <Notice text={error} />
            <PrimaryButton
              label={stale ? (selectedEventId ? '최신 일정 불러오기 (입력 초기화)' : '최신 계획 확인') : '지출 적정성 확인하기'}
              onPress={() => checkSpending()}
              disabled={pending || (!stale && !canSubmit)}
            />
          </View>

          {selectedEvent && !stale && (
            <Pressable onPress={() => checkSpending(true)} hitSlop={8} accessibilityRole="link" style={styles.wireLink}>
              <Text style={styles.wireLinkText}>일정 삭제 미리보기</Text>
            </Pressable>
          )}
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
