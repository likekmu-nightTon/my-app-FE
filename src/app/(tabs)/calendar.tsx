import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmountSheet } from '@/components/calendar/amount-sheet';
import { EventCard } from '@/components/calendar/event-card';
import { MonthCalendar, type DotTone } from '@/components/calendar/month-calendar';
import { SCREEN_PADDING } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MOCK_CALENDAR, TODAY, type CalendarEvent } from '@/data/calendar-mock';
import { isPast, saveEstimate, useCalendarEvents } from '@/data/calendar-store';
import { MOCK_HOME, type CategoryKey } from '@/data/mock';
import { dateKey, parseDateKey } from '@/utils/date';
import { won } from '@/utils/format';

const categoryName = (e: CalendarEvent) =>
  e.categoryLabel ?? MOCK_HOME.plan.categories.find((c) => c.key === e.category)?.shortName ?? e.category;

const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/;

const today = parseDateKey(TODAY);

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const events = useCalendarEvents();

  // route param `date`(YYYY-MM-DD)로 선택 날짜·표시 월 지정. 예: 추가 일정 등록 후
  const params = useLocalSearchParams<{ date?: string; nonce?: string }>();
  const paramDate = params.date && DATE_PARAM.test(params.date) ? params.date : null;
  const initial = paramDate ?? TODAY;
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [view, setView] = useState(() => {
    const d = parseDateKey(initial);
    return { year: d.year, month: d.month };
  });
  const [selected, setSelected] = useState(initial);

  // 이미 열려 다른 날짜를 보고 있던 경우에도 param 날짜로 맞춘다
  const paramKey = `${params.date ?? ''}|${params.nonce ?? ''}`;
  const [prevParamKey, setPrevParamKey] = useState(paramKey);
  if (paramKey !== prevParamKey) {
    setPrevParamKey(paramKey);
    if (paramDate) {
      const d = parseDateKey(paramDate);
      setView({ year: d.year, month: d.month });
      setSelected(paramDate);
    }
  }
  useEffect(() => {
    if (paramDate) scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [paramKey, paramDate]);

  // 시트: open과 대상 일정을 따로 둬서 닫히는 애니메이션 동안 내용이 유지되게
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetEventId, setSheetEventId] = useState<string | null>(null);
  const sheetEvent = events.find((e) => e.id === sheetEventId) ?? null;

  const moveMonth = (delta: number) => {
    const d = new Date(view.year, view.month - 1 + delta, 1);
    const next = { year: d.getFullYear(), month: d.getMonth() + 1 };
    setView(next);
    // 오늘이 있는 달이면 오늘, 아니면 1일을 선택
    setSelected(next.year === today.year && next.month === today.month ? TODAY : dateKey(next.year, next.month, 1));
  };

  const dots: Record<string, DotTone> = {};
  for (const e of events) {
    dots[e.date] = isPast(e) ? 'past' : e.amount != null ? 'filled' : 'needed';
  }

  const upcoming = events.filter((e) => !isPast(e)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const expectedTotal = upcoming.reduce((sum, e) => sum + (e.amount ?? 0), 0);
  const neededCount = upcoming.filter((e) => e.amount == null).length;

  const dayEvents = events.filter((e) => e.date === selected);
  const dayIsPast = selected < TODAY;

  const openSheet = (e: CalendarEvent) => {
    setSheetEventId(e.id);
    setSheetOpen(true);
  };

  /** 저장으로 닫힌 경우에만, 시트가 완전히 닫힌 뒤 알림 (iOS: 닫히는 중 Alert는 안 뜰 수 있음) */
  const savedAlertPending = useRef(false);
  const handleSheetDismiss = () => {
    if (!savedAlertPending.current) return;
    savedAlertPending.current = false;
    Alert.alert('예상 지출을 저장했어요', undefined, [{ text: '확인' }], { cancelable: false });
  };

  const handleSave = (amount: number, category: CategoryKey) => {
    if (!sheetEvent) return;
    saveEstimate(sheetEvent.id, amount, category);
    savedAlertPending.current = true;
    setSheetOpen(false);
    // TODO: 초과 시 조정 방안 화면으로 이동
  };

  const renderCards = (list: CalendarEvent[], past = false) => (
    <View style={styles.cards}>
      {list.map((e) => (
        <EventCard
          key={e.id}
          event={e}
          categoryName={categoryName(e)}
          past={past}
          onPressAmount={() => openSheet(e)}
        />
      ))}
    </View>
  );

  return (
    <View style={styles.screen}>
      {/* 고정 헤더 */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.headerTitle}>캘린더</Text>
        <View style={styles.syncPill}>
          <View style={styles.syncDot} />
          <Text style={styles.syncText} numberOfLines={1}>
            {MOCK_CALENDAR.syncLabel}
          </Text>
        </View>
      </View>

      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <MonthCalendar
          year={view.year}
          month={view.month}
          selected={selected}
          dots={dots}
          onSelect={setSelected}
          onPrev={() => moveMonth(-1)}
          onNext={() => moveMonth(1)}
        />

        {dayEvents.length === 0 ? (
          <>
            {/* (A) 일정 없는 날: 요약 + 다가오는 일정 전체 */}
            <View style={styles.summary}>
              <View style={styles.summaryText}>
                <Text style={styles.summaryLabel}>남은 일정 예상 지출</Text>
                <Text style={styles.summaryAmount}>{won(expectedTotal)}</Text>
              </View>
              {neededCount > 0 && (
                <View style={styles.neededPill}>
                  <Text style={styles.neededText}>{neededCount}개 입력 필요</Text>
                </View>
              )}
            </View>
            <Text style={styles.sectionTitle}>다가오는 일정</Text>
            {renderCards(upcoming)}
          </>
        ) : (
          <>
            {/* (B) 다가오는 일정이 있는 날 / (C) 지난 일정이 있는 날 */}
            <Text style={styles.sectionTitle}>{dayIsPast ? '지난 일정' : '예정된 일정'}</Text>
            {renderCards(dayEvents, dayIsPast)}
          </>
        )}
      </ScrollView>

      <AmountSheet
        visible={sheetOpen}
        event={sheetEvent}
        events={events}
        onClose={() => setSheetOpen(false)}
        onSave={handleSave}
        onDismiss={handleSheetDismiss}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 16,
    backgroundColor: Colors.surface,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text,
  },
  syncPill: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 26,
    paddingHorizontal: 12,
    borderRadius: 13,
    backgroundColor: Colors.card,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.syncDot,
  },
  syncText: {
    flexShrink: 1,
    fontSize: 13,
    color: Colors.iconMuted,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SCREEN_PADDING,
    paddingTop: 8,
    paddingBottom: 48, // 하단 탭바의 + 버튼에 가리지 않도록
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderRadius: 22,
    backgroundColor: Colors.card,
  },
  summaryText: {
    flex: 1,
    gap: 4,
  },
  summaryLabel: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  summaryAmount: {
    fontSize: 30,
    fontWeight: '800',
    color: Colors.text,
  },
  neededPill: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.dangerSoft,
  },
  neededText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.danger,
  },
  sectionTitle: {
    marginTop: 28,
    marginBottom: 14,
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  cards: {
    gap: 12,
  },
});
