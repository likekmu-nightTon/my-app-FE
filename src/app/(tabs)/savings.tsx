import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ColorValue,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ProgressBar } from '@/components/progress-bar';
import { FAB_LIFT } from '@/components/tab-bar';
import { Colors } from '@/constants/colors';
import { MonthView } from '@/components/month-ui';
import { choose, reportError } from '@/utils/actions';
import { requestPreview, save, type Snapshot } from '@/data/month-store';
import { savingsData, type SavingTip, type MonthComparison, type BudgetCategory } from '@/data/month-views';
import type { Category as CategoryKey } from '@/types/api';
import type { SummarySegmentTone } from '@/data/mock';
import { formatNumber, won } from '@/utils/format';

// ---------------------------------------------------------------------------
// constants & helpers
// ---------------------------------------------------------------------------
type TabKey = 'tips' | 'compare' | 'category';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'tips', label: '추천 방안' },
  { key: 'compare', label: '지난달과 비교' },
  { key: 'category', label: '카테고리별' },
];

const TIPS_PAGE = TABS.findIndex((t) => t.key === 'tips');

/** route param `tab` 값 → 탭. 예: /savings?tab=recommend (목표 화면의 "절약 방안 보기") */
const TAB_PARAM: Record<string, TabKey> = {
  recommend: 'tips',
  compare: 'compare',
  category: 'category',
};

type SavingsParams = {
  tab?: string;
  /** 같은 tab 값으로 다시 들어와도 다시 맞추도록 매번 바뀌는 값 */
  nonce?: string;
  /** 방안을 적용할 목표 id (목표 화면의 "절약 방안 보기"). 없으면 대표 목표에 적용 */
  goalId?: string;
};

const SEGMENT_COLORS: Record<SummarySegmentTone, ColorValue> = {
  white: Colors.surface,
  blue: Colors.primary,
  orange: Colors.warningBar,
  gray: Colors.darkSegmentGray,
};

/** 사용률 상태 기준 */
const DANGER_RATIO = 0.85;
const CAUTION_RATIO = 0.8;

/** 비교 막대: 최댓값의 1.15배를 100%로 */
const COMPARE_SCALE = 1.15;

type Status = 'danger' | 'caution' | 'ok';

const STATUS_STYLE: Record<Status, { label: string; bg: ColorValue; fg: ColorValue; bar: ColorValue }> = {
  danger: { label: '초과 위험', bg: Colors.dangerSoft, fg: Colors.danger, bar: Colors.warningBar },
  caution: { label: '주의', bg: Colors.cautionSoft, fg: Colors.caution, bar: Colors.warningBar },
  ok: { label: '여유', bg: Colors.primarySoft, fg: Colors.primary, bar: Colors.primary },
};

const statusOf = (ratio: number): Status =>
  ratio >= DANGER_RATIO ? 'danger' : ratio >= CAUTION_RATIO ? 'caution' : 'ok';

/** "쇼핑 · 꾸밈" → "쇼핑" */
const firstWord = (name: string) => name.split(' · ')[0];

// ---------------------------------------------------------------------------
// screen
// ---------------------------------------------------------------------------
export default function SavingsScreen() {
  return <MonthView tab>{(snapshot) => <Savings key={snapshot.home.version} snapshot={snapshot} />}</MonthView>;
}
function Savings({ snapshot }: { snapshot: Snapshot }) {
  const insets = useSafeAreaInsets();
  const { width: pageWidth } = useWindowDimensions();
  const data = useMemo(() => savingsData(snapshot), [snapshot]);

  const params = useLocalSearchParams<SavingsParams>();
  const target = params.goalId ? snapshot.finance.goals.find((g) => g.goalId === Number(params.goalId))
    : snapshot.finance.goals.find((g) => g.primary);
  const paramPage = params.tab && TAB_PARAM[params.tab] ? TABS.findIndex((t) => t.key === TAB_PARAM[params.tab!]) : -1;

  const [initialPage] = useState(paramPage >= 0 ? paramPage : TIPS_PAGE);
  const [pageIndex, setPageIndex] = useState(initialPage);
  const [pageHeights, setPageHeights] = useState<number[]>([]);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const scrollRef = useRef<ScrollViewInstance>(null);
  const pagerRef = useRef<ScrollViewInstance>(null);
  /** 탭 이름을 눌러 스크롤 중일 때의 목표 페이지. 지나가는 중간 페이지로 탭이 깜빡이지 않도록 */
  const scrollTargetRef = useRef<number | null>(null);

  const categoryByKey = useMemo(() => {
    const map = {} as Record<CategoryKey, BudgetCategory>;
    data.categories.forEach((c) => (map[c.key] = c));
    return map;
  }, [data.categories]);

  const totalSavings = data.tips.reduce((sum, t) => sum + t.amount, 0);

  const goToPage = (index: number) => {
    scrollTargetRef.current = index;
    setPageIndex(index);
    pagerRef.current?.scrollTo({ x: index * pageWidth, animated: true });
  };

  // route param으로 탭 지정: 화면이 이미 열려 다른 탭에 가 있던 경우에도 맞춘다.
  // 탭 표시(state)는 렌더 중에 바로 바꾸고, 스크롤 위치는 effect에서 맞춘다.
  const paramKey = `${params.tab ?? ''}|${params.nonce ?? ''}`;
  const [prevParamKey, setPrevParamKey] = useState(paramKey);
  if (paramKey !== prevParamKey) {
    setPrevParamKey(paramKey);
    if (paramPage >= 0) setPageIndex(paramPage);
  }
  useEffect(() => {
    if (paramPage < 0) return;
    scrollTargetRef.current = paramPage;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    pagerRef.current?.scrollTo({ x: paramPage * pageWidth, animated: false });
  }, [paramKey, paramPage, pageWidth]); // paramKey: 새로 이동해 올 때마다 실행

  const handlePagerScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
    const target = scrollTargetRef.current;
    if (target !== null) {
      if (index !== target) return;
      scrollTargetRef.current = null;
    }
    if (index !== pageIndex && index >= 0 && index < TABS.length) setPageIndex(index);
  };

  const handlePageLayout = (index: number, height: number) =>
    setPageHeights((prev) => {
      if (prev[index] === height) return prev;
      const next = [...prev];
      next[index] = height;
      return next;
    });

  const toggleTip = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const applySelected = async () => {
    const tips = data.tips.filter((t) => selected.has(t.id));
    if (!target) {
      if (params.goalId) throw new Error('선택한 목표가 없어요. 다시 선택해 주세요.');
      router.push({ pathname: '/plan', params: { reduce: tips.map((t) => t.category).join(','), version: snapshot.home.version } });
      return;
    }
    const { items } = await requestPreview(snapshot, (api) => api.tips());
    const cuts = items.filter((row) => selected.has(row.tipId));
    if (cuts.length !== tips.length || cuts.some((row) => !tips.some((t) =>
      t.id === row.tipId && t.category === row.category && t.amount === row.amount
    ))) throw new Error('추천 방안이 달라졌어요. 금액을 다시 확인해 주세요.');
    const amount = cuts.reduce((sum, t) => sum + t.amount, 0);
    if (await choose(target.name + '에 ' + won(amount) + '을 적립할까요?', ['적용']) !== 0) return;
    await save(snapshot, (api, v) => api.applyTips(v, target.goalId,
      cuts.map(({ category, amount, tipId }) => ({ category, amount, tipId }))));
    router.setParams({ goalId: undefined });
    router.navigate({ pathname: '/goals', params: { goal: String(target.goalId), focus: 'plan', nonce: String(Date.now()) } });
  };

  const showApplyButton = pageIndex === TIPS_PAGE && selected.size > 0;

  const pages: Record<TabKey, ReactNode> = {
    tips: <TipsTab tips={data.tips} categoryByKey={categoryByKey} selected={selected} onToggle={toggleTip} />,
    compare: <CompareTab rows={data.comparison} categoryByKey={categoryByKey} />,
    category: <CategoryTab categories={data.categories} />,
  };

  return (
    <View style={styles.screen}>
      {/* 고정 헤더 */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.headerTitle}>절약</Text>
        <Text style={styles.headerMeta}>
          {data.month}월 · 남은 {data.remainingDays}일
        </Text>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, showApplyButton && styles.scrollContentWithButton]}
        directionalLockEnabled
        showsVerticalScrollIndicator={false}>
        <SummaryCard total={totalSavings} summary={target ? { ...data.summary, goalTitle: target.name, travelBudget: target.savedAmount } : data.summary} />

        <SegmentTabs value={TABS[pageIndex].key} onChange={(key) => goToPage(TABS.findIndex((t) => t.key === key))} />

        {/* 가로 페이저: 화면 전체 폭으로 펼치고 각 페이지가 좌우 여백을 갖는다.
            높이는 현재 페이지의 높이에 맞춘다(측정 전에는 내용 높이 그대로). */}
        <ScrollView
          ref={pagerRef}
          horizontal
          pagingEnabled
          directionalLockEnabled
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: initialPage * pageWidth, y: 0 }}
          onScroll={handlePagerScroll}
          onScrollBeginDrag={() => (scrollTargetRef.current = null)}
          scrollEventThrottle={16}
          style={[styles.pager, { height: pageHeights[pageIndex] }]}
          contentContainerStyle={styles.pagerContent}>
          {TABS.map((t, i) => (
            <View
              key={t.key}
              style={[styles.page, { width: pageWidth }]}
              onLayout={(e) => handlePageLayout(i, e.nativeEvent.layout.height)}>
              {pages[t.key]}
            </View>
          ))}
        </ScrollView>
      </ScrollView>

      {showApplyButton && (
        <Pressable
          accessibilityRole="button"
          onPress={() => void applySelected().catch(reportError)}
          style={({ pressed }) => [styles.applyBar, pressed && styles.applyBarPressed]}>
          <Text style={styles.applyBarText}>방안 {selected.size}개 {target ? '적용하기' : '계획에서 확인하기'}</Text>
        </Pressable>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// summary
// ---------------------------------------------------------------------------
function SummaryCard({ total, summary }: { total: number; summary: ReturnType<typeof savingsData>['summary'] }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>이번 달 더 아낄 수 있는 돈</Text>
      <Text style={styles.summaryAmount}>최대 {won(total)}</Text>

      <View style={styles.segmentBar}>
        {summary.segments.map((s, i) => (
          <View key={i} style={{ flex: s.ratio, backgroundColor: SEGMENT_COLORS[s.tone] }} />
        ))}
      </View>

      <Text style={styles.summaryFooter}>
        모두 실천하면 {summary.goalTitle}{' '}
        <Text style={styles.summaryFooterStrong}>
          {formatNumber(summary.travelBudget)} → {won(summary.travelBudget + total)}
        </Text>
        까지 가능해요
      </Text>
    </View>
  );
}

function SegmentTabs({ value, onChange }: { value: TabKey; onChange: (key: TabKey) => void }) {
  return (
    <View style={styles.tabs} accessibilityRole="tablist">
      {TABS.map((t) => {
        const selected = t.key === value;
        return (
          <Pressable
            key={t.key}
            style={styles.tab}
            onPress={() => onChange(t.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}>
            <Text style={[styles.tabLabel, selected && styles.tabLabelSelected]}>{t.label}</Text>
            {selected && <View style={styles.tabUnderline} />}
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// tab 1: 추천 방안
// ---------------------------------------------------------------------------
function TipsTab({
  tips,
  categoryByKey,
  selected,
  onToggle,
}: {
  tips: SavingTip[];
  categoryByKey: Record<CategoryKey, BudgetCategory>;
  selected: Set<string>;
  onToggle: (id: string) => void;
}) {
  return (
    <View style={styles.list}>
      {!tips.length && <Text style={styles.tipDesc}>지금 줄일 수 있는 예산이 없어요.</Text>}
      {tips.map((tip) => {
        const checked = selected.has(tip.id);
        return (
          <Pressable
            key={tip.id}
            onPress={() => onToggle(tip.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            style={[styles.card, styles.tipCard, checked && styles.tipCardSelected]}>
            <View style={styles.tipTopRow}>
              <View style={styles.tag}>
                <Text style={styles.tagText}>{categoryByKey[tip.category].shortName}</Text>
              </View>
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked && <Icon name={{ ios: 'checkmark', android: 'check' }} size={14} color={Colors.surface} />}
              </View>
            </View>
            <View style={styles.tipTitleRow}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipAmount}>-{formatNumber(tip.amount)}</Text>
            </View>
            <Text style={styles.tipDesc}>{tip.description}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// tab 2: 지난달과 비교
// ---------------------------------------------------------------------------
function CompareTab({
  rows,
  categoryByKey,
}: {
  rows: MonthComparison[];
  categoryByKey: Record<CategoryKey, BudgetCategory>;
}) {
  const items = rows.map((r) => ({
    ...r,
    name: categoryByKey[r.category].shortName,
    diff: r.projected - r.lastMonth,
  }));
  const up = items.filter((i) => i.diff > 0).sort((a, b) => b.diff - a.diff);
  const down = items.filter((i) => i.diff < 0).sort((a, b) => a.diff - b.diff);
  const best = down[0];

  const scaleMax = Math.max(...items.flatMap((i) => [i.lastMonth, i.projected]), 1) * COMPARE_SCALE;

  return (
    <View>
      <View style={styles.compareSummaryRow}>
        <CompareSummary
          label="더 쓰는 곳"
          count={up.length}
          color={Colors.danger}
          names={up.map((i) => firstWord(i.name))}
        />
        <CompareSummary
          label="덜 쓰는 곳"
          count={down.length}
          color={Colors.primary}
          names={down.map((i) => firstWord(i.name))}
        />
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.lastMonthBar }]} />
          <Text style={styles.legendText}>지난달</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.warningBar }]} />
          <Text style={styles.legendText}>더 쓰는 곳</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
          <Text style={styles.legendText}>덜 쓰는 곳</Text>
        </View>
      </View>

      <View style={styles.list}>
        {items.map((item) => {
          const isUp = item.diff > 0;
          const isDown = item.diff < 0;
          return (
            <View key={item.category} style={styles.card}>
              <View style={styles.compareHead}>
                <Text style={styles.compareName}>{item.name}</Text>
                {isUp || isDown ? (
                  <Text style={[styles.compareDiff, { color: isUp ? Colors.danger : Colors.primary }]}>
                    {isUp ? '▲' : '▼'} {formatNumber(Math.abs(item.diff))}
                  </Text>
                ) : (
                  <Text style={styles.compareSame}>비슷해요</Text>
                )}
              </View>
              <View style={styles.compareBarRow}>
                <View style={styles.compareBar}>
                  <ProgressBar ratio={item.lastMonth / scaleMax} height={10} color={Colors.lastMonthBar} />
                </View>
                <Text style={styles.compareLast}>{formatNumber(item.lastMonth)}</Text>
              </View>
              <View style={styles.compareBarRow}>
                <View style={styles.compareBar}>
                  <ProgressBar
                    ratio={item.projected / scaleMax}
                    height={10}
                    color={isUp ? Colors.warningBar : Colors.primary}
                  />
                </View>
                <Text style={styles.compareProjected}>{formatNumber(item.projected)}</Text>
              </View>
            </View>
          );
        })}

        {best && (
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>
              {best.name}을 {won(Math.abs(best.diff))} 덜 쓰고 있어요
            </Text>
            <Text style={styles.infoSub}>아낀 돈을 어떻게 할까요?</Text>
            <View style={styles.infoButtons}>
              <Pressable
                style={[styles.pill, styles.pillPrimary]}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/plan', params: { edit: 'goal' } })}>
                <Text style={styles.pillPrimaryText}>저축 계획 수정</Text>
              </Pressable>
              <Pressable
                style={[styles.pill, styles.pillSecondary]}
                accessibilityRole="button"
                onPress={() => router.push('/plan')}>
                <Text style={styles.pillSecondaryText}>참았던 곳에 더 쓰기</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

function CompareSummary({
  label,
  count,
  color,
  names,
}: {
  label: string;
  count: number;
  color: ColorValue;
  names: string[];
}) {
  return (
    <View style={styles.compareSummaryCard}>
      <Text style={styles.compareSummaryLabel}>{label}</Text>
      <Text style={[styles.compareSummaryCount, { color }]}>{count}개</Text>
      <Text style={styles.compareSummaryLabel} numberOfLines={1}>
        {names.length > 0 ? names.join(' · ') : '없어요'}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// tab 3: 카테고리별
// ---------------------------------------------------------------------------
function CategoryTab({ categories }: { categories: BudgetCategory[] }) {
  const rows = [...categories].sort((a, b) => b.ratio - a.ratio);

  return (
    <View>
      <Text style={styles.categoryCaption}>예산을 많이 쓴 순서예요</Text>
      <View style={styles.list}>
        {rows.map((row) => {
          const s = STATUS_STYLE[row.remaining <= 0 ? 'danger' : statusOf(row.ratio)];
          return (
            <View key={row.id} style={styles.card}>
              <View style={styles.categoryHead}>
                <Text style={styles.categoryName}>{row.shortName}{row.reserved ? ' · 예약 ' + won(row.reserved) : ''}</Text>
                <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
                  <Text style={[styles.statusText, { color: s.fg }]}>
                    {row.remaining < 0 ? '초과' : row.remaining === 0 ? '잔액 없음' : s.label}
                  </Text>
                </View>
              </View>

              <View style={styles.categoryAmountRow}>
                <Text style={styles.categorySpent}>
                  {formatNumber(row.used)}
                  <Text style={styles.categoryPlanned}> / {formatNumber(row.planned)}</Text>
                </Text>
                <Text style={[styles.categoryPercent, { color: s.fg }]}>{Math.round(row.ratio * 100)}%</Text>
              </View>

              <ProgressBar ratio={row.ratio} height={8} color={s.bar} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// styles (기준: iPhone 16, 393pt. 디자인 px / 2.98)
// ---------------------------------------------------------------------------
const H_PADDING = 20;
const CARD_PADDING = 20;
const TIP_BORDER = 2;
const APPLY_BAR_HEIGHT = 56;
/** 탭바 위로 튀어나온 + 버튼과 겹치지 않도록 */
const APPLY_BAR_BOTTOM = FAB_LIFT + 12;
const SCROLL_BOTTOM = 48;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.surface,
  },

  // header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: H_PADDING,
    paddingBottom: 14,
    backgroundColor: Colors.surface,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  headerMeta: {
    fontSize: 14,
    color: Colors.textSecondary,
  },

  // scroll
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: H_PADDING,
    paddingTop: 4,
    paddingBottom: SCROLL_BOTTOM, // 하단 탭바의 + 버튼에 가리지 않도록
  },
  scrollContentWithButton: {
    paddingBottom: APPLY_BAR_BOTTOM + APPLY_BAR_HEIGHT + 20,
  },

  // horizontal pager (좌우 여백을 상쇄해 화면 전체 폭으로)
  pager: {
    marginHorizontal: -H_PADDING,
  },
  pagerContent: {
    alignItems: 'flex-start', // 페이지가 가장 긴 페이지 높이로 늘어나지 않도록
  },
  page: {
    paddingHorizontal: H_PADDING,
  },

  // summary card
  summaryCard: {
    backgroundColor: Colors.dark,
    borderRadius: 26,
    paddingHorizontal: CARD_PADDING,
    paddingTop: 22,
    paddingBottom: 20,
  },
  summaryLabel: {
    fontSize: 14,
    color: Colors.darkMuted,
  },
  summaryAmount: {
    marginTop: 10,
    fontSize: 32,
    fontWeight: '800',
    color: Colors.surface,
    letterSpacing: -0.5,
  },
  segmentBar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    marginTop: 14,
  },
  summaryFooter: {
    marginTop: 14,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.darkMuted,
  },
  summaryFooterStrong: {
    fontWeight: '700',
    color: Colors.surface,
  },

  // segment tabs
  tabs: {
    flexDirection: 'row',
    marginTop: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
  },
  tabLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.iconMuted,
  },
  tabLabelSelected: {
    fontWeight: '800',
    color: Colors.text,
  },
  tabUnderline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
    height: 3,
    backgroundColor: Colors.text,
  },

  // shared card list
  list: {
    marginTop: 16,
    gap: 12,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 22,
    padding: CARD_PADDING,
  },

  // tips
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.divider,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 13,
    color: Colors.iconMuted,
  },
  tipTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
  },
  tipTitle: {
    flexShrink: 1,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  tipAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primary,
  },
  tipDesc: {
    marginTop: 8,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  tipCard: {
    // 선택 시 테두리 두께만큼 내용이 밀리지 않도록 항상 투명 테두리를 둔다
    borderWidth: TIP_BORDER,
    borderColor: 'transparent',
    padding: CARD_PADDING - TIP_BORDER,
  },
  tipCardSelected: {
    backgroundColor: Colors.surface,
    borderColor: Colors.primary,
  },
  tipTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  // 하단 고정 적용 버튼
  applyBar: {
    position: 'absolute',
    left: H_PADDING,
    right: H_PADDING,
    bottom: APPLY_BAR_BOTTOM,
    height: APPLY_BAR_HEIGHT,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  applyBarPressed: {
    opacity: 0.85,
  },
  applyBarText: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.surface,
  },

  // compare
  compareSummaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  compareSummaryCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 4,
  },
  compareSummaryLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  compareSummaryCount: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 13,
    color: Colors.iconMuted,
  },
  compareHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  compareName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  compareDiff: {
    fontSize: 14,
    fontWeight: '700',
  },
  compareSame: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  compareBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  compareBar: {
    flex: 1,
  },
  compareLast: {
    width: 76,
    textAlign: 'right',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  compareProjected: {
    width: 76,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  infoCard: {
    backgroundColor: Colors.infoSoft,
    borderRadius: 22,
    padding: CARD_PADDING,
    marginTop: 4,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  infoSub: {
    marginTop: 4,
    fontSize: 14,
    color: Colors.iconMuted,
  },
  infoButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  pill: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillPrimary: {
    backgroundColor: Colors.primary,
  },
  pillSecondary: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillPrimaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.surface,
  },
  pillSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },

  // category
  categoryCaption: {
    marginTop: 16,
    fontSize: 14,
    color: Colors.iconMuted,
  },
  categoryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  statusBadge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  categoryAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 10,
  },
  categorySpent: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  categoryPlanned: {
    fontSize: 14,
    fontWeight: '400',
    color: Colors.textSecondary,
  },
  categoryPercent: {
    fontSize: 14,
    fontWeight: '700',
  },
});
