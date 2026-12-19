import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { Notice, useTask } from '@/components/month-ui';
import { PrimaryButton } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { messageFor, requestPreview, save, type Snapshot } from '@/data/month-store';
import { eventShortfalls } from '@/data/month-views';
import { setReview } from '@/data/review-store';
import type { Change, EventCategory, EventPreview, MonthEvent } from '@/types/api';
import { notify } from '@/utils/actions';
import { parseDateKey, weekdayOf } from '@/utils/date';
import { formatNumber, won } from '@/utils/format';

/** 시트 카테고리 칩 (디자인 05-calender-3 순서와 이름) */
const SHEET_CATEGORIES: { key: EventCategory; label: string }[] = [
  { key: 'SOCIAL', label: '약속 · 행사' },
  { key: 'FOOD', label: '식비' },
  { key: 'HOBBY', label: '취미 · 자기계발' },
  { key: 'SHOPPING', label: '쇼핑 · 꾸밈' },
];
const categoryName = (key: EventCategory | undefined) =>
  SHEET_CATEGORIES.find((c) => c.key === key)?.label ?? (key === 'OTHER' ? '기타' : '미분류');

const QUICK_ADDS = [
  { label: '+1만', amount: 10_000 },
  { label: '+3만', amount: 30_000 },
  { label: '+5만', amount: 50_000 },
];
/** 입력 가능한 최대 금액 */
const MAX_AMOUNT = 99_999_999;
/** 입력이 멈춘 뒤 미리보기를 요청하기까지 */
const PREVIEW_DELAY_MS = 400;

type Props = {
  visible: boolean;
  /** 금액을 입력할 일정. 닫히는 애니메이션 동안에도 내용을 유지하려고 visible과 따로 받는다 */
  event: MonthEvent | null;
  /** 현재 월 데이터 (계획 변경 감지용) */
  snapshot: Snapshot;
  onClose: () => void;
  /** 시트가 완전히 닫힌 뒤 */
  onDismiss?: () => void;
};

// 일정의 다른 값(제목·날짜·시간·Google 연결)은 그대로 두고 금액과 카테고리만 바꾼다.
function updateOf(event: MonthEvent, expectedAmount: number, category: EventCategory | undefined): Change {
  return {
    action: 'UPDATE',
    eventId: event.eventId,
    title: event.title,
    date: event.date,
    startTime: event.startTime ?? null,
    googleEventId: event.googleEventId,
    expectedAmount,
    category,
  };
}

/** [금액 시트] 다가오는 일정의 예상 지출 입력 (B03 미리보기 → B05 저장) */
export function AmountSheet({ visible, event, snapshot, onClose, onDismiss }: Props) {
  /** 숫자만 담는다. ''이면 미입력(null) */
  const [digits, setDigits] = useState('');
  const [category, setCategory] = useState<EventCategory | undefined>('SOCIAL');
  // 입력을 시작한 시점의 월 데이터. 이 버전으로만 미리보기·저장한다.
  const [base, setBase] = useState(snapshot);
  const [preview, setPreview] = useState<{ key: string; value: EventPreview } | null>(null);
  const [previewError, setPreviewError] = useState('');
  const sequence = useRef(0);
  const { pending, error, run } = useTask();

  // 열릴 때마다 그 일정 값으로 초기화 (렌더 중 이전 값 비교)
  const openKey = visible && event ? String(event.eventId) : null;
  const [prevOpenKey, setPrevOpenKey] = useState<string | null>(null);
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (openKey && event) {
      setDigits(event.expectedAmount === null ? '' : String(event.expectedAmount));
      setCategory(event.category ?? 'SOCIAL');
      setBase(snapshot);
      setPreview(null);
      setPreviewError('');
    }
  }

  const amount = digits ? Number(digits) : null;
  const stale = base.month !== snapshot.month || base.home.version !== snapshot.home.version;
  const inputKey = base.home.version + '|' + category + '|' + digits;

  // 금액·카테고리가 바뀌고 입력이 멈추면 B03(UPDATE) 미리보기로 초과 여부를 확인한다.
  useEffect(() => {
    if (!visible || !event || amount === null || stale) return;
    const timer = setTimeout(() => {
      const token = ++sequence.current;
      requestPreview(base, (api, v) => api.previewEvent(v, updateOf(event, amount, category)))
        .then((value) => {
          if (token !== sequence.current) return;
          setPreview({ key: inputKey, value });
          setPreviewError('');
        })
        .catch((e) => {
          if (token === sequence.current) setPreviewError(messageFor(e));
        });
    }, PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [visible, event, amount, category, base, stale, inputKey]);

  if (!event) return null;

  const { month, day } = parseDateKey(event.date);
  const name = categoryName(category);
  const shown = amount === null ? null : preview;
  const fresh = shown?.key === inputKey;

  const handleChange = (text: string) => {
    let next = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    // "원"만 지워진 경우(백스페이스) → 숫자 한 자리를 지운다
    const prevText = digits ? `${formatNumber(Number(digits))}원` : '';
    if (text.length < prevText.length && next === digits) next = next.slice(0, -1);
    setDigits(next ? String(Math.min(MAX_AMOUNT, Number(next))) : '');
  };

  // 계획이 바뀌면 입력값은 유지한 채 최신 버전으로 다시 미리보기한다.
  const rebase = () => {
    if (!snapshot.events.some((e) => e.eventId === event.eventId)) {
      onClose();
      notify('삭제된 일정이에요. 캘린더를 확인해 주세요.');
      return;
    }
    setBase(snapshot);
    setPreview(null);
    setPreviewError('');
  };

  const submit = () =>
    void run(async () => {
      if (amount === null || stale) return;
      const change = updateOf(event, amount, category);
      // 입력 직후 바로 누른 경우 등 미리보기가 현재 입력과 다르면 다시 확인한다.
      const checked = fresh && shown
        ? shown.value
        : await requestPreview(base, (api, v) => api.previewEvent(v, change));
      if (checked.status === 'OVER_BUDGET') {
        // 추가 일정 흐름과 같은 예산 초과 화면(결과 B)에서 조정안을 골라 B05로 저장한다.
        setReview({ base, change, preview: checked, category: name });
        onClose();
        router.push('/schedule/result-b');
        return;
      }
      await save(base, (api, v) => api.saveEvent(v, change, 'NONE'));
      onClose();
      notify('예상 지출을 저장했어요');
    });

  const notice = (() => {
    if (!shown) return null;
    const p = shown.value;
    const impact = p.categoryImpact;
    if (p.status === 'OVER_BUDGET') {
      const gap = eventShortfalls(p);
      const byCategory = gap.category > 0 && impact;
      return (
        <View style={[styles.notice, styles.noticeOver, !fresh && styles.dim]}>
          <Text style={styles.noticeOverTitle}>{won(byCategory ? gap.category : gap.monthly)} 초과예요</Text>
          <Text style={styles.noticeOverBody}>
            {byCategory
              ? `${name} 남은 예산은 ${won(Math.max(0, impact.remainingBefore))}이에요`
              : `이번 달 여유 금액은 ${won(Math.max(0, p.availableBefore ?? 0))}이에요`}
            . 저장하면 조정 방법을 제안해 드려요
          </Text>
        </View>
      );
    }
    return (
      <View style={[styles.notice, styles.noticeOk, !fresh && styles.dim]}>
        <Text style={styles.noticeOkText}>
          {impact
            ? `${name} 남은 예산 ${won(Math.max(0, impact.remainingBefore))} 안에서 쓸 수 있어요`
            : `이번 달 여유 금액 ${won(Math.max(0, p.availableBefore ?? 0))} 안에서 쓸 수 있어요`}
        </Text>
      </View>
    );
  })();

  return (
    <BottomSheet visible={visible} onClose={pending ? () => {} : onClose} onDismiss={onDismiss}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        pointerEvents={pending ? 'none' : 'auto'}>
        <Text style={styles.when}>
          {month}월 {day}일 ({weekdayOf(event.date)}){event.startTime ? ' · ' + event.startTime : ''}
        </Text>
        <Text style={styles.title}>{event.title}</Text>

        <Text style={[styles.label, styles.sectionGap]}>카테고리</Text>
        <View style={styles.chips}>
          {SHEET_CATEGORIES.map(({ key, label }) => {
            const on = key === category;
            return (
              <Pressable
                key={key}
                onPress={() => setCategory(key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, styles.sectionGap]}>예상 지출</Text>
        <TextInput
          value={digits ? `${formatNumber(Number(digits))}원` : ''}
          onChangeText={handleChange}
          placeholder="0원"
          placeholderTextColor={Colors.textSecondary}
          keyboardType="number-pad"
          style={styles.input}
          accessibilityLabel="예상 지출 금액"
        />

        <View style={styles.quickRow}>
          {QUICK_ADDS.map((q) => (
            <QuickButton
              key={q.label}
              label={q.label}
              onPress={() => setDigits((d) => String(Math.min(MAX_AMOUNT, Number(d || 0) + q.amount)))}
            />
          ))}
          <QuickButton label="지우기" muted onPress={() => setDigits('')} />
        </View>

        {notice}
      </ScrollView>

      <View style={styles.button}>
        <Notice
          text={
            error ||
            (stale ? '계획이 변경됐어요. 최신 계획으로 다시 확인해 주세요.' : '') ||
            (amount !== null ? previewError : '')
          }
        />
        {stale ? (
          <PrimaryButton label="최신 계획으로 다시 확인" onPress={rebase} disabled={pending} />
        ) : (
          <PrimaryButton label="예상 지출 저장" disabled={pending || amount === null} onPress={submit} />
        )}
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
  dim: {
    opacity: 0.5,
  },
  button: {
    paddingTop: 16,
    gap: 8,
  },
  pressed: {
    opacity: 0.7,
  },
});
