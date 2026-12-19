import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { BottomBar, PrimaryButton, SCREEN_PADDING, ScreenHeader, goHome } from '@/components/schedule/parts';
import { EventSheet } from '@/components/spending/event-sheet';
import { Colors } from '@/constants/colors';
import { MonthView, Notice, useTask, Action, Page } from '@/components/month-ui';
import { save as persist, requestPreview, type Snapshot } from '@/data/month-store';
import { setSettlement } from '@/data/spending-review';
import { budgets } from '@/data/month-views';
import { categories as categoryOrder, type Category } from '@/types/api';
import { labels, eventLabels } from '@/utils/category';
import { defaultDay, formatDotDate, parseDotDate } from '@/utils/date';
import { formatNumber, won } from '@/utils/format';

export default function NewSpendingScreen() {
  return <MonthView>{(snapshot) => <Form snapshot={snapshot} />}</MonthView>;
}
function Form({ snapshot }: { snapshot: Snapshot }) {
  const { id, eventId } = useLocalSearchParams<{ id?: string; eventId?: string }>();
  const [base, setBase] = useState(snapshot);
  const item = base.items.find((it) => it.kind === 'EXPENSE' && it.id === Number(id));
  const categories = budgets(base);
  const data = { today: formatDotDate(defaultDay(base.month)), categoryOrder };
  const [linkedEventId, setLinkedEventId] = useState<string | null>(eventId ?? null);
  const linkedEvent = base.events.find((e) => String(e.eventId) === linkedEventId);
  const [amountDigits, setAmountDigits] = useState(String(item?.amount ?? linkedEvent?.actualAmount ?? ''));
  const [category, setCategory] = useState<Category>(item?.category ?? 'FOOD');
  const [name, setName] = useState(item?.memo ?? '');
  const [date, setDate] = useState(item ? formatDotDate(item.date) : data.today);
  const [deleting, setDeleting] = useState(false);
  const { run, pending, error } = useTask();
  const stale = base.home.version !== snapshot.home.version;
  const [sheetOpen, setSheetOpen] = useState(false);

  const amount = Number(amountDigits || 0);
  const canSave = amountDigits.length > 0 && (!!linkedEvent || amount > 0);
  if ((id && !item) || (linkedEventId && !linkedEvent))
    return (
      <Page title="지출">
        <Action label="내역이 변경됐어요 · 홈으로" onPress={goHome} />
      </Page>
    );

  const amountText = amountDigits ? won(Number(amountDigits)) : '';
  const onChangeAmount = (text: string) => {
    let digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    // 지우기로 "원"만 지워진 경우 → 숫자 한 자리를 지운 것으로 처리
    if (text.length < amountText.length && digits === amountDigits) digits = digits.slice(0, -1);
    if (digits.length <= 13) setAmountDigits(digits);
  };

  const budget = categories.find((c) => c.key === category);
  const save = (remove = false) =>
    void run(async () => {
      if (stale) {
        if (item || linkedEvent) {
          router.back();
          return;
        }
        setBase(snapshot);
        return;
      }
      if (linkedEvent) {
        const preview = await requestPreview(base, (api, v) => api.previewSettlement(v, linkedEvent.eventId, amount));
        setSettlement({ base, event: linkedEvent, preview });
        router.push({ pathname: '/spending/cut-plan', params: { eventId: linkedEvent.eventId } });
        return;
      }
      const day = parseDotDate(date) ?? date.trim();
      if (!remove && !day.startsWith(base.month + '-')) throw new Error('선택한 월 안의 날짜를 입력해 주세요.');
      const result = await persist(base, (api, v) =>
        remove && item
          ? api.deleteExpense(v, item.id)
          : api.saveExpense(v, { date: day, category, memo: name.trim(), amount }, item?.id)
      );
      const warning = result.warnings.find((w) => w.category === category) ?? result.warnings[0];
      if (!remove && warning)
        router.replace({ pathname: '/spending/over-budget', params: { category: warning.category } });
      else goHome();
    });
  return (
    <View style={styles.screen} pointerEvents={pending ? 'none' : 'auto'}>
      <ScreenHeader title={item ? '지출 수정' : linkedEvent ? '일정 정산' : '추가 지출'} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.label}>금액</Text>
          <TextInput
            accessibilityLabel="지출 금액"
            selectTextOnFocus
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

                const on = !linkedEvent && key === category;
                return (
                  <Pressable
                    key={key}
                    disabled={!!linkedEvent}
                    onPress={() => setCategory(key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{c?.shortName ?? labels[key]}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Field>

          <Field label="내용">
            <TextInput
              editable={!linkedEvent}
              value={linkedEvent?.title ?? name}
              onChangeText={setName}
              placeholder="어디에 썼나요?"
              placeholderTextColor={Colors.textSecondary}
              style={styles.input}
              returnKeyType="next"
            />
          </Field>

          <Field label="날짜">
            <TextInput
              editable={!linkedEvent}
              value={linkedEvent ? formatDotDate(linkedEvent.date) : date}
              onChangeText={setDate}
              placeholder={data.today}
              placeholderTextColor={Colors.textSecondary}
              style={styles.input}
            />
          </Field>

          {!item && (
            <Field label="연결할 일정 (선택)">
              <Pressable
                onPress={() => setSheetOpen(true)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.input, styles.select, pressed && styles.pressed]}>
                <Text style={styles.selectText} numberOfLines={1}>
                  {linkedEvent ? `${linkedEvent.title} · ${linkedEvent.date}` : '일정 선택 안 함'}
                </Text>
                <Icon name={{ ios: 'chevron.down', android: 'keyboard_arrow_down' }} size={18} color={Colors.text} />
              </Pressable>
              <Text style={styles.helper}>
                {linkedEvent
                  ? linkedEvent.category ? eventLabels[linkedEvent.category] + ' · 실제 지출로 교체해요.' : '일정은 한 번만 정산돼요.'
                  : '일정에 연결하면 예상 지출과 실제 지출을 비교해 드려요'}
              </Text>
            </Field>
          )}
          {item && !stale && (
            <Text
              style={styles.helper}
              accessibilityRole="button"
              onPress={() => (deleting ? save(true) : setDeleting(true))}>
              {deleting ? '이 내역 삭제 확정' : '지출 삭제'}
            </Text>
          )}
          {linkedEvent && (
            <View style={styles.budgetBox}>
              <Text style={styles.budgetText}>
                예상 지출 {linkedEvent.expectedAmount === null ? '미입력' : won(linkedEvent.expectedAmount)}
                {linkedEvent.actualAmount !== null ? ' · 기존 정산 ' + won(linkedEvent.actualAmount) : ''}
              </Text>
            </View>
          )}

          {budget && !linkedEvent && (
            <View style={styles.budgetBox}>
              <Text style={styles.budgetText}>
                {budget.shortName} 남은 예산 <Text style={styles.bold}>{won(budget.remaining)}</Text>
                <Text style={styles.muted}>
                  {' '}
                  (계획 {formatNumber(budget.planned)} 중 {formatNumber(budget.spent)} 사용)
                </Text>
              </Text>
            </View>
          )}
        </ScrollView>

        <BottomBar>
          <Notice text={error} />
          <PrimaryButton
            label={stale ? '최신 내역 확인' : linkedEvent ? '정산 미리보기' : item ? '수정하기' : '저장'}
            onPress={() => save()}
            disabled={pending || (!canSave && !stale)}
          />
        </BottomBar>
      </KeyboardAvoidingView>

      <EventSheet
        events={base.events}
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
