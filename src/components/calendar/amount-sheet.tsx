import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { PrimaryButton } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MOCK_CALENDAR, type CalendarEvent } from '@/data/calendar-mock';
import { isPast } from '@/data/calendar-store';
import { MOCK_HOME, type CategoryKey } from '@/data/mock';
import { parseDateKey, weekdayOf } from '@/utils/date';
import { formatNumber, won } from '@/utils/format';

const CATEGORIES = MOCK_HOME.plan.categories;
const categoryName = (key: CategoryKey) => CATEGORIES.find((c) => c.key === key)?.shortName ?? key;

/** 입력 가능한 최대 금액 */
const MAX_AMOUNT = 99_999_999;

type Props = {
  visible: boolean;
  /** 금액을 입력할 일정. 닫히는 애니메이션 동안에도 내용을 유지하려고 visible과 따로 받는다 */
  event: CalendarEvent | null;
  /** 남은 예산 계산용 전체 일정 */
  events: CalendarEvent[];
  onClose: () => void;
  onSave: (amount: number, category: CategoryKey) => void;
  /** 시트가 완전히 닫힌 뒤 */
  onDismiss?: () => void;
};

/** [금액 시트] 일정의 예상 지출 입력 */
export function AmountSheet({ visible, event, events, onClose, onSave, onDismiss }: Props) {
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState<CategoryKey>('social');

  // 열릴 때마다 그 일정 값으로 초기화 (렌더 중 이전 값 비교)
  const openKey = visible && event ? event.id : null;
  const [prevOpenKey, setPrevOpenKey] = useState<string | null>(null);
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (openKey && event) {
      setAmount(event.amount ?? 0);
      setCategory(event.category);
    }
  }

  if (!event) return null;

  const { month, day } = parseDateKey(event.date);

  // 남은 예산 = (예산 − 사용액) − 같은 카테고리 다른 다가오는 일정들의 예상 금액
  const budget = CATEGORIES.find((c) => c.key === category);
  const reserved = events
    .filter((e) => e.id !== event.id && !isPast(e) && e.category === category)
    .reduce((sum, e) => sum + (e.amount ?? 0), 0);
  const remaining = Math.max(0, (budget ? budget.planned - budget.spent : 0) - reserved);
  const over = amount - remaining;
  const name = categoryName(category);

  const handleChange = (text: string) => {
    let digits = text.replace(/[^0-9]/g, '');
    // "원"만 지워진 경우(백스페이스) → 숫자 한 자리를 지운다
    const prevText = amount > 0 ? `${formatNumber(amount)}원` : '';
    if (text.length < prevText.length && digits === String(amount)) digits = digits.slice(0, -1);
    setAmount(Math.min(MAX_AMOUNT, Number(digits || '0')));
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} onDismiss={onDismiss}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Text style={styles.when}>
          {month}월 {day}일 ({weekdayOf(event.date)}) · {event.time}
        </Text>
        <Text style={styles.title}>{event.title}</Text>

        <Text style={[styles.label, styles.sectionGap]}>카테고리</Text>
        <View style={styles.chips}>
          {MOCK_CALENDAR.sheetCategories.map((key) => {
            const on = key === category;
            return (
              <Pressable
                key={key}
                onPress={() => setCategory(key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{categoryName(key)}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, styles.sectionGap]}>예상 지출</Text>
        <TextInput
          value={amount > 0 ? `${formatNumber(amount)}원` : ''}
          onChangeText={handleChange}
          placeholder="0원"
          placeholderTextColor={Colors.textSecondary}
          keyboardType="number-pad"
          style={styles.input}
          accessibilityLabel="예상 지출 금액"
        />

        <View style={styles.quickRow}>
          {MOCK_CALENDAR.quickAdds.map((q) => (
            <QuickButton
              key={q.label}
              label={q.label}
              onPress={() => setAmount((a) => Math.min(MAX_AMOUNT, a + q.amount))}
            />
          ))}
          <QuickButton label="지우기" muted onPress={() => setAmount(0)} />
        </View>

        {amount > 0 &&
          (over > 0 ? (
            <View style={[styles.notice, styles.noticeOver]}>
              <Text style={styles.noticeOverTitle}>{won(over)} 초과예요</Text>
              <Text style={styles.noticeOverBody}>
                {name} 남은 예산은 {won(remaining)}이에요. 저장하면 조정 방법을 제안해 드려요
              </Text>
            </View>
          ) : (
            <View style={[styles.notice, styles.noticeOk]}>
              <Text style={styles.noticeOkText}>
                {name} 남은 예산 {won(remaining)} 안에서 쓸 수 있어요
              </Text>
            </View>
          ))}
      </ScrollView>

      <View style={styles.button}>
        <PrimaryButton label="예상 지출 저장" disabled={amount <= 0} onPress={() => onSave(amount, category)} />
      </View>
    </BottomSheet>
  );
}

function QuickButton({ label, muted, onPress }: { label: string; muted?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.quick, pressed && styles.pressed]}>
      <Text style={[styles.quickText, muted && styles.quickTextMuted]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  content: {
    paddingTop: 18,
    paddingBottom: 4,
  },
  when: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  title: {
    marginTop: 6,
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.iconMuted,
  },
  sectionGap: {
    marginTop: 24,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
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
  input: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 0,
    fontSize: 40,
    fontWeight: '800',
    color: Colors.text,
    borderBottomWidth: 2,
    borderBottomColor: Colors.text,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 18,
  },
  quick: {
    flex: 1,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  quickTextMuted: {
    fontWeight: '600',
    color: Colors.iconMuted,
  },
  notice: {
    marginTop: 16,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  noticeOver: {
    backgroundColor: Colors.dangerSoft,
    gap: 6,
  },
  noticeOverTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.danger,
  },
  noticeOverBody: {
    fontSize: 15,
    lineHeight: 21,
    color: Colors.danger,
  },
  noticeOk: {
    backgroundColor: Colors.card,
  },
  noticeOkText: {
    fontSize: 15,
    lineHeight: 21,
    color: Colors.iconMuted,
  },
  button: {
    paddingTop: 16,
  },
  pressed: {
    opacity: 0.7,
  },
});
