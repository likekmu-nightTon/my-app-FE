import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MonthView } from '@/components/month-ui';
import { AmountSheet } from '@/components/calendar/amount-sheet';
import { EventCard } from '@/components/calendar/event-card';
import { MonthCalendar, type DotTone } from '@/components/calendar/month-calendar';
import { SCREEN_PADDING } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import type { CalendarEvent } from '@/data/calendar-mock';
import { eventDots } from '@/data/calendar-store';
import { loadMonth, type Snapshot } from '@/data/month-store';
import type { MonthEvent } from '@/types/api';
import { defaultDay, shifted, todayKey, parseDateKey } from '@/utils/date';
import { eventLabels } from '@/utils/category';
import { won } from '@/utils/format';

export default function CalendarScreen() {
  return (
    <MonthView tab allowEmpty>
      {(snapshot) => <Calendar snapshot={snapshot} />}
    </MonthView>
  );
}
function Calendar({ snapshot }: { snapshot: Snapshot }) {
  const insets = useSafeAreaInsets();
  const { month } = snapshot;
  const params = useLocalSearchParams<{ date?: string; nonce?: string }>();
  const paramDate = params.date?.startsWith(month + '-') ? params.date : undefined;
  const TODAY = todayKey();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [selected, setSelected] = useState(paramDate ?? defaultDay(month));
  // 금액 시트: 닫히는 애니메이션 동안 내용을 유지하려고 일정과 열림 상태를 따로 둔다
  const [sheetEvent, setSheetEvent] = useState<MonthEvent | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const view = parseDateKey(month + '-01');
  const selectionKey = month + '|' + params.nonce + '|' + paramDate;
  const [previousKey, setPreviousKey] = useState(selectionKey);
  if (selectionKey !== previousKey) {
    setPreviousKey(selectionKey);
    setSelected(paramDate ?? defaultDay(month));
  }
  useEffect(() => {
    if (paramDate) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [paramDate, params.nonce]);
  const moveMonth = (delta: number) => void loadMonth(shifted(month, delta));
  const dots: Record<string, DotTone> = eventDots(snapshot.events);
  const events = snapshot.events.map((e) => ({
    id: String(e.eventId),
    date: e.date,
    title: e.title,
    time: e.startTime ?? '',
    category: e.category && e.category !== 'OTHER' ? e.category.toLowerCase() as CalendarEvent['category'] : 'social' as const,
    amount: e.actualAmount ?? e.expectedAmount,
    settled: e.actualAmount !== null,
    categoryLabel: [e.category && eventLabels[e.category], e.actualAmount !== null ? '정산 완료' : e.expectedAmount === null ? '예상 미입력' : '예상 지출'].filter(Boolean).join(' · '),
  }));
  type Card = (typeof events)[number];
  const upcoming = events.filter((e) => e.date >= TODAY);
  const expectedTotal = upcoming.reduce((s, e) => s + (e.settled ? 0 : e.amount ?? 0), 0);
  const neededCount = events.filter((e) => !e.settled && e.date < TODAY).length;
  const dayEvents = events.filter((e) => e.date === selected);
  const dayIsPast = selected < TODAY;
  // 아직 지나지 않은 일정(오늘보다 뒤)은 예상 지출 입력, 오늘·지난 일정과 정산된 일정은 정산으로 간다.
  const isUpcoming = (e: Card) => e.date > TODAY && !e.settled;
  const pressAmount = (e: Card) => {
    const source = snapshot.events.find((x) => String(x.eventId) === e.id);
    if (source && isUpcoming(e)) {
      setSheetEvent(source);
      setSheetOpen(true);
    } else {
      router.push({ pathname: '/spending', params: { eventId: e.id } });
    }
  };
  const renderCards = (list: Card[], past = false) => (
    <View style={styles.cards}>
      {list.map((e) => (
        <EventCard
          key={e.id}
          event={e}
          categoryName={e.categoryLabel ?? ''}
          past={past}
          onEdit={() => router.push({ pathname: '/schedule', params: { id: e.id } })}
          amountAction={isUpcoming(e) ? '예상 지출 입력' : '정산'}
          onPressAmount={() => pressAmount(e)}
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
          <Text style={styles.syncText} numberOfLines={1} accessibilityRole="button"
            onPress={() => router.push({ pathname: '/schedule', params: { date: selected } })}>
            {snapshot.home.plan ? '이번 달 일정 ' + events.length + '개' : '계획 미설정'}
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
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
                  <Text style={styles.neededText}>{neededCount}개 정산 필요</Text>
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
        snapshot={snapshot}
        onClose={() => setSheetOpen(false)}
        onDismiss={() => setSheetEvent(null)}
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
