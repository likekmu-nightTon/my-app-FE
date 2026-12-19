import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddMenuDim, AddMenuPills, useAddMenuProgress, type AddMenuItemKey } from '@/components/add-menu';
import { Icon } from '@/components/icon';
import { SCREEN_PADDING, ScreenHeader } from '@/components/schedule/parts';
import { FAB_SIZE } from '@/components/tab-bar';
import { Colors } from '@/constants/colors';
import { MonthView } from '@/components/month-ui';
import { loadMonth, requestPreview, save, type Snapshot } from '@/data/month-store';
import { choose, reportError } from '@/utils/actions';
import type { RecordEntry } from '@/types/finance';
import { incomeLabels } from '@/data/income-mock';
import { type Category } from '@/types/api';
import { incomeNames, labels, eventLabels } from '@/utils/category';
import { shifted, parseDateKey, WEEKDAYS } from '@/utils/date';
import { formatNumber, won } from '@/utils/format';

type Filter = 'all' | 'income' | 'expense';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'income', label: '수입' },
  { key: 'expense', label: '지출' },
];

const CATEGORY_ICONS: Record<Category | 'EVENT', ComponentProps<typeof Icon>['name']> = {
  FOOD: { ios: 'fork.knife', android: 'restaurant' },
  TRANSIT: { ios: 'tram.fill', android: 'tram' },
  SUBSCRIPTION: { ios: 'play.rectangle', android: 'subscriptions' },
  SOCIAL: { ios: 'person.2', android: 'group' },
  CAFE: { ios: 'cup.and.saucer', android: 'local_cafe' },
  SHOPPING: { ios: 'bag', android: 'shopping_bag' },
  DAILY: { ios: 'cart', android: 'shopping_cart' },
  HOBBY: { ios: 'figure.run', android: 'fitness_center' },
  EVENT: { ios: 'calendar', android: 'calendar_month' },
};

/** 850000 → '+850,000', -412000 → '-412,000', 0 → '0' */
const signed = (n: number) => (n > 0 ? `+${formatNumber(n)}` : formatNumber(n));

/** '2026-12-19' → '12월 19일 (토)' */
const dateLabel = (key: string) => {
  const { month, day, weekday } = parseDateKey(key);
  return `${month}월 ${day}일 (${WEEKDAYS[weekday]})`;
};

/** FAB 아래 여백 (safe area 포함) */
const fabBottomOf = (insetBottom: number) => Math.max(insetBottom - 8, 20);
const MENU_GAP_ABOVE_FAB = 14;

// ---------------------------------------------------------------------------
// screen
// ---------------------------------------------------------------------------
export default function RecordScreen() {
  return <MonthView allowEmpty>{(data) => <Records snapshot={data} />}</MonthView>;
}
function Records({ snapshot }: { snapshot: Snapshot }) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('all');
  const [menuOpen, setMenuOpen] = useState(false);
  const progress = useAddMenuProgress(menuOpen);

  // 다른 화면으로 이동(blur)하면 메뉴를 닫는다 → 돌아왔을 때 닫힌 상태
  useFocusEffect(useCallback(() => () => setMenuOpen(false), []));

  const { month, home, ledger } = snapshot;
  const { incomeTotal: income, expenseTotal: expense, items } = ledger;
  const showBaseIncome = filter !== 'expense' && !!home.plan && ledger.baseIncome > 0;
  const groups = useMemo(() => {
    const byDate = new Map<string, RecordEntry[]>();
    for (const it of items) {
      if (filter !== 'all' && (filter === 'income') !== (it.kind === 'INCOME')) continue;
      const existing = byDate.get(it.date) ?? [];
      existing.push(it);
      byDate.set(it.date, existing);
    }
    return Array.from(byDate, ([date, list]) => ({ date, list, total: list.reduce((s, i) => s + (i.kind === 'INCOME' ? i.amount : -i.amount), 0) }));
  }, [items, filter]);
  const moveMonth = (delta: number) => void loadMonth(shifted(month, delta));

  const handleSelect = (key: AddMenuItemKey) => {
    setMenuOpen(false);
    if (key === 'expense') router.push('/spending');
    else if (key === 'schedule') router.push('/schedule');
    else if (key === 'income') router.push('/income');
  };

  const fabBottom = fabBottomOf(insets.bottom);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="내역" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: fabBottom + FAB_SIZE + 24 }]}
        showsVerticalScrollIndicator={false}>
        {/* 월 이동 */}
        <View style={styles.monthRow}>
          <Pressable onPress={() => moveMonth(-1)} hitSlop={8} accessibilityLabel="이전 달" style={styles.monthArrow}>
            <Icon name={{ ios: 'chevron.left', android: 'chevron_left' }} size={15} color={Colors.textSecondary} />
          </Pressable>
          <Text style={styles.monthText}>{Number(month.slice(-2))}월</Text>
          <Pressable onPress={() => moveMonth(1)} hitSlop={8} accessibilityLabel="다음 달" style={styles.monthArrow}>
            <Icon name={{ ios: 'chevron.right', android: 'chevron_right' }} size={15} color={Colors.textSecondary} />
          </Pressable>
        </View>

        {/* 요약 카드 */}
        <View style={styles.summary}>
          <SummaryCell label="수입" value={signed(income)} blue={income > 0} />
          <View style={styles.summaryDivider} />
          <SummaryCell label="지출" value={signed(-expense)} />
          <View style={styles.summaryDivider} />
          <SummaryCell label="남은 돈" value={formatNumber(income - expense)} />
        </View>

        {/* 세그먼트 */}
        <View style={styles.segment}>
          {FILTERS.map((f) => {
            const on = f.key === filter;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.segmentItem, on && styles.segmentItemOn]}>
                <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* 날짜별 목록 */}
        {filter !== 'income' &&
          home.warnings.map((w) => (
            <Pressable
              key={w.category}
              style={styles.row}
              onPress={() => router.push({ pathname: '/spending/over-budget', params: { category: w.category } })}>
              <Text style={styles.rowTitle}>
                {labels[w.category]} 예산 초과 · {won(w.excess)} ›
              </Text>
            </Pressable>
          ))}
        {showBaseIncome && (
          <View style={styles.group}>
            <View style={styles.dateRow}>
              <Text style={styles.dateText}>월 수입</Text>
              <Text style={styles.dateTotal}>{signed(ledger.baseIncome)}원</Text>
            </View>
            <View style={styles.dateDivider} />
            {Object.entries(incomeNames).map(([key, name]) => {
              const value = home.plan!.income[key as keyof typeof incomeNames];
              return value > 0 ? (
                <Pressable
                  style={styles.row}
                  key={key}
                  onPress={() => router.push({ pathname: '/plan', params: { edit: 'income' } })}>
                  <View style={styles.rowIcon}>
                    <Icon name={{ ios: 'arrow.up', android: 'arrow_upward' }} size={18} color={Colors.primary} />
                  </View>
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle}>{name}</Text>
                    <Text style={styles.rowCategory}>수입</Text>
                  </View>
                  <Text style={[styles.rowAmount, styles.blue]}>{signed(value)}</Text>
                </Pressable>
              ) : null;
            })}
          </View>
        )}
        {groups.length === 0 && !showBaseIncome ? (
          <Text style={styles.empty}>내역이 없어요</Text>
        ) : (
          groups.map((g) => (
            <View key={g.date} style={styles.group}>
              <View style={styles.dateRow}>
                <Text style={styles.dateText}>{dateLabel(g.date)}</Text>
                <Text style={styles.dateTotal}>{signed(g.total)}원</Text>
              </View>
              <View style={styles.dateDivider} />
              {g.list.map((it) => (
                <RecordRow key={it.kind + it.id} item={it} snapshot={snapshot} />
              ))}
            </View>
          ))
        )}
      </ScrollView>

      {/* + 메뉴: dim은 헤더까지 화면 전체를 덮는다 */}
      <AddMenuDim open={menuOpen} progress={progress} onClose={() => setMenuOpen(false)} />
      <AddMenuPills
        open={menuOpen}
        progress={progress}
        onSelect={handleSelect}
        style={[styles.menu, { bottom: fabBottom + FAB_SIZE + MENU_GAP_ABOVE_FAB }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={menuOpen ? '메뉴 닫기' : '추가'}
        accessibilityState={{ expanded: menuOpen }}
        onPress={() => setMenuOpen((v) => !v)}
        style={({ pressed }) => [styles.fab, { bottom: fabBottom }, pressed && styles.pressed]}>
        <Icon name={{ ios: 'plus', android: 'add' }} size={26} color={Colors.surface} />
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------------------
// parts
// ---------------------------------------------------------------------------
function SummaryCell({ label, value, blue }: { label: string; value: string; blue?: boolean }) {
  return (
    <View style={styles.summaryCell}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, blue && styles.blue]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function RecordRow({ item, snapshot }: { item: RecordEntry; snapshot: Snapshot }) {
  const income = item.kind === 'INCOME';
  const event = item.kind === 'EVENT';
  const name = income ? incomeLabels[item.category] : event
    ? [item.startTime, item.category ? eventLabels[item.category] : '일정 정산'].filter(Boolean).join(' · ')
    : labels[item.category];
  const openIncome = async () => {
    const { items } = await requestPreview(snapshot, (api) => api.incomes());
    const row = items.find((i) => i.incomeId === item.id);
    if (!row) throw new Error('이미 삭제된 추가 수입이에요.');
    router.push({ pathname: '/income', params: { id: row.incomeId } });
  };
  const remove = async () => {
    if (await choose(item.name + ' 수입과 연결 적립을 삭제할까요?', ['삭제']) === 0)
      await save(snapshot, (api, v) => api.deleteIncome(v, item.id));
  };
  return (
    <Pressable
      accessibilityRole="button"
      onLongPress={income ? () => void remove().catch(reportError) : undefined}
      accessibilityHint={income ? '길게 눌러 삭제' : undefined}
      onPress={() => income
        ? void openIncome().catch(reportError)
        : router.push({ pathname: '/spending', params: event ? { eventId: item.id } : { id: item.id } })}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.rowIcon}>
        <Icon name={income ? { ios: 'plus', android: 'add' } : CATEGORY_ICONS[event ? 'EVENT' : item.category]} size={18} color={Colors.iconMuted} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {item.name || name}
        </Text>
        <Text style={styles.rowCategory}>
          {name} · {event ? '재정산' : '수정'}
        </Text>
      </View>
      <Text style={styles.rowAmount}>{signed(income ? item.amount : -item.amount)}</Text>
    </Pressable>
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
    paddingTop: 8,
  },
  blue: {
    color: Colors.primary,
  },
  pressed: {
    opacity: 0.85,
  },

  // month
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginBottom: 18,
  },
  monthArrow: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthText: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },

  // summary
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  summaryCell: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  summaryDivider: {
    width: 1,
    height: 44,
    backgroundColor: Colors.border,
  },
  summaryLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },

  // segment
  segment: {
    flexDirection: 'row',
    marginTop: 17,
    height: 48,
    padding: 4,
    borderRadius: 24,
    backgroundColor: Colors.card,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  segmentItemOn: {
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  segmentTextOn: {
    fontWeight: '700',
    color: Colors.text,
  },

  // list
  empty: {
    marginTop: 48,
    textAlign: 'center',
    fontSize: 15,
    color: Colors.textSecondary,
  },
  group: {
    marginTop: 18,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 12,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  dateTotal: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  dateDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 13,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.iconCircle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconIncome: {
    backgroundColor: Colors.menuIconBg,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  rowCategory: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  rowAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },

  // + menu
  menu: {
    right: SCREEN_PADDING,
    alignItems: 'flex-end',
  },
  fab: {
    position: 'absolute',
    right: SCREEN_PADDING,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
