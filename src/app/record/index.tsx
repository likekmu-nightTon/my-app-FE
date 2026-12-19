import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddMenuDim, AddMenuPills, useAddMenuProgress, type AddMenuItemKey } from '@/components/add-menu';
import { Icon } from '@/components/icon';
import { SCREEN_PADDING, ScreenHeader } from '@/components/schedule/parts';
import { FAB_SIZE } from '@/components/tab-bar';
import { Colors } from '@/constants/colors';
import { MOCK_RECORDS, type RecordCategory, type RecordItem } from '@/data/mock';
import { dateKey, parseDateKey, WEEKDAYS } from '@/utils/date';
import { formatNumber } from '@/utils/format';

type Filter = 'all' | 'income' | 'expense';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'income', label: '수입' },
  { key: 'expense', label: '지출' },
];

const CATEGORY_ICONS: Record<RecordCategory, ComponentProps<typeof Icon>['name']> = {
  social: { ios: 'person.2', android: 'group' },
  food: { ios: 'fork.knife', android: 'restaurant' },
  subscription: { ios: 'play.rectangle', android: 'smart_display' },
  shopping: { ios: 'bag', android: 'shopping_bag' },
  transport: { ios: 'tram.fill', android: 'subway' },
  hobby: { ios: 'dumbbell', android: 'fitness_center' },
  essentials: { ios: 'cart', android: 'shopping_cart' },
  income: { ios: 'arrow.up', android: 'arrow_upward' },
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
  const insets = useSafeAreaInsets();
  const [ym, setYm] = useState({ year: MOCK_RECORDS.defaultYear, month: MOCK_RECORDS.defaultMonth });
  const [filter, setFilter] = useState<Filter>('all');
  const [menuOpen, setMenuOpen] = useState(false);
  const progress = useAddMenuProgress(menuOpen);

  // 다른 화면으로 이동(blur)하면 메뉴를 닫는다 → 돌아왔을 때 닫힌 상태
  useFocusEffect(useCallback(() => () => setMenuOpen(false), []));

  const monthData = MOCK_RECORDS.months[dateKey(ym.year, ym.month, 1).slice(0, 7)];
  const income = monthData?.income ?? 0;
  const expense = monthData?.expense ?? 0;

  const groups = useMemo(() => {
    const items = (monthData?.items ?? []).filter((it) =>
      filter === 'all' ? true : filter === 'income' ? it.amount > 0 : it.amount < 0,
    );
    const byDate = new Map<string, RecordItem[]>();
    for (const it of items) byDate.set(it.date, [...(byDate.get(it.date) ?? []), it]);
    return [...byDate.entries()]
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .map(([date, list]) => ({ date, list, total: list.reduce((s, it) => s + it.amount, 0) }));
  }, [monthData, filter]);

  const moveMonth = (delta: number) =>
    setYm(({ year, month }) => {
      const m = month + delta;
      if (m < 1) return { year: year - 1, month: 12 };
      if (m > 12) return { year: year + 1, month: 1 };
      return { year, month: m };
    });

  const handleSelect = (key: AddMenuItemKey) => {
    setMenuOpen(false);
    if (key === 'expense') router.push('/spending');
    else if (key === 'schedule') router.push('/schedule');
    else console.log('[record] add menu selected:', key);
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
          <Text style={styles.monthText}>{ym.month}월</Text>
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
        {groups.length === 0 ? (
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
                <RecordRow key={it.id} item={it} />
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

function RecordRow({ item }: { item: RecordItem }) {
  const isIncome = item.amount > 0;
  return (
    <Pressable
      onPress={() => console.log('[record] item pressed:', item.id, item.title)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.rowIcon, isIncome && styles.rowIconIncome]}>
        <Icon
          name={CATEGORY_ICONS[item.category]}
          size={18}
          color={isIncome ? Colors.primary : Colors.iconMuted}
        />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.rowCategory}>{MOCK_RECORDS.categoryLabels[item.category]}</Text>
      </View>
      <Text style={[styles.rowAmount, isIncome && styles.blue]}>{signed(item.amount)}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// styles (기준: iPhone 16, 393pt. 디자인 px / 2.977)
// ---------------------------------------------------------------------------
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
