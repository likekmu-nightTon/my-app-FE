import { MonthView, Notice } from '@/components/month-ui';
import { dDay } from '@/utils/date';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RingChart, type RingSegment } from '@/components/goal/ring-chart';
import { Icon } from '@/components/icon';
import { ProgressBar } from '@/components/progress-bar';
import { Colors } from '@/constants/colors';
import { goalSummary, goalDetail, useGoalDetail, type AppliedTip } from '@/data/goal-store';
import type { GoalDetail, GoalSummary, RichText } from '@/data/mock';
import { choose, reportError } from '@/utils/actions';
import { save, type Snapshot } from '@/data/month-store';
import type { GoalView } from '@/types/finance';
import { formatNumber, ratioOf, won } from '@/utils/format';
import { shortDotDate } from '@/utils/goal';

/** 같은 param 값으로 다시 이동해도 받는 화면이 변화를 감지하도록 매번 바뀌는 값 */
const newNonce = () => String(Date.now());

const dDayLabel = (daysLeft: number | null) => (daysLeft === null ? '기한 없음' : dDay(daysLeft));

// ---------------------------------------------------------------------------
// screen
// ---------------------------------------------------------------------------
export default function GoalsScreen() {
  return (
    <MonthView tab>
      {(snapshot) => <Goals snapshot={snapshot} />}
    </MonthView>
  );
}
function Goals({ snapshot }: { snapshot: Snapshot }) {
  const insets = useSafeAreaInsets();
  const chipGoals = snapshot.finance.goals.map((item) => ({ summary: goalSummary(item), item }));
  const defaultId = chipGoals[0]?.summary.id ?? '';
  const params = useLocalSearchParams<{ created?: string; goal?: string; nonce?: string; focus?: string }>();
  const paramGoal = chipGoals.find((g) => g.summary.id === params.goal)?.summary.id;
  const [selectedId, setSelectedId] = useState<string>(paramGoal ?? defaultId);
  /** focus=plan 으로 들어온 목표: "달성 계획" 카드까지 스크롤 (절약 탭에서 방안 적용 후) */
  const [planFocusGoal, setPlanFocusGoal] = useState<string | null>(() =>
    params.focus === 'plan' ? (paramGoal ?? null) : null,
  );
  const scrollRef = useRef<ScrollViewInstance>(null);
  const chipScrollRef = useRef<ScrollViewInstance>(null);
  /** 마지막으로 그려진 "달성 계획" 카드 위치 (스크롤 안 y) */
  const planYRef = useRef<{ goalId: string; y: number } | null>(null);
  /** 카드 위치를 아직 모를 때: 그려지면 스크롤할 목표 id */
  const pendingPlanRef = useRef<string | null>(null);

  // route param으로 목표 지정 (예: 홈의 목표 카드, 새 목표 추가 후). 이미 열려 다른 목표를 보고 있던 경우에도 맞춘다.
  const paramKey = `${params.goal ?? ''}|${params.nonce ?? ''}`;
  const [prevParamKey, setPrevParamKey] = useState(paramKey);
  if (paramKey !== prevParamKey) {
    setPrevParamKey(paramKey);
    if (paramGoal) setSelectedId(paramGoal);
    setPlanFocusGoal(params.focus === 'plan' ? (paramGoal ?? null) : null);
  }

  const scrollToPlan = (y: number) =>
    // 카드 위가 칩에 딱 붙지 않게 카드 사이 간격만큼 여유를 둔다
    scrollRef.current?.scrollTo({ y: Math.max(0, y - SECTION_GAP), animated: true });

  const lastChipId = chipGoals[chipGoals.length - 1]?.summary.id;
  const selectedIsLast = selectedId === lastChipId;
  useEffect(() => {
    if (!paramGoal) return;
    // 칩 줄 끝의 목표(새로 추가한 목표)가 선택되면 칩이 보이도록 끝까지 스크롤
    if (paramGoal === lastChipId) chipScrollRef.current?.scrollToEnd({ animated: false });
    if (planFocusGoal !== paramGoal) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      return;
    }
    // 사용한 focus는 지워서, 나중에 다른 화면에서 목표만 지정해 들어와도 다시 스크롤되지 않게 한다
    router.setParams({ focus: undefined });
    const known = planYRef.current;
    if (known?.goalId === paramGoal) scrollToPlan(known.y);
    else pendingPlanRef.current = paramGoal; // 카드가 그려지면 onPlanLayout에서 스크롤
  }, [paramKey, paramGoal, lastChipId, planFocusGoal]);

  const onPlanLayout = (goalId: string, y: number) => {
    planYRef.current = { goalId, y };
    if (pendingPlanRef.current === goalId) {
      pendingPlanRef.current = null;
      scrollToPlan(y);
    }
  };

  const entry = chipGoals.find((g) => g.summary.id === selectedId) ?? chipGoals[0];
  const { goal: current, history, error } = useGoalDetail(snapshot, entry?.item);
  const goal = current && goalSummary(current);
  const content = current && goalDetail(current, history);
  const cutTotal = content?.appliedTips.reduce((sum, tip) => sum + tip.amount, 0) ?? 0;
  const manage = async (g: GoalView) => {
    const id = g.goalId;
    const action = await choose(g.name, ['수정 · 삭제', '추가 적립', ...(!g.primary ? ['대표 목표로 지정'] : []),
      ...(g.monthlySaving > 0 ? ['월 저축 계획 ' + won(g.monthlySaving) + ' 적립'] : [])]);
    if (action < 0) return;
    if (action === 0 || action === 1) {
      router.push({ pathname: '/goal/new', params: { id, mode: action === 0 ? 'edit' : 'deposit' } });
    } else if (!g.primary && action === 2) {
      await save(snapshot, (api, v) => api.setPrimary(v, id));
    } else {
      await save(snapshot, (api, v) => api.deposit(v, id, { fromPlanned: g.monthlySaving }));
    }
  };

  const selectGoal = (id: string) => {
    setSelectedId(id);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const openSavingTips = () =>
    // nonce: 같은 tab 값으로 다시 와도 절약 화면이 변화를 감지하도록
    // goalId: 절약 탭에서 적용한 방안을 이 목표에 저장하고 다시 돌아오도록
    router.navigate({
      pathname: '/savings',
      params: { tab: 'recommend', nonce: newNonce(), goalId: goal?.id },
    });

  return (
    <View style={styles.screen}>
      {/* 고정 영역: 헤더 + 목표 칩 (흰 배경으로 아래 카드가 비치지 않게) */}
      <View style={[styles.fixedTop, { paddingTop: insets.top + 12 }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>목표</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/goal/new')}
            style={({ pressed }) => [styles.newGoalButton, pressed && styles.pressed]}>
            <Text style={styles.newGoalText}>+ 새 목표</Text>
          </Pressable>
        </View>
        <ScrollView
          ref={chipScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chips}
          onContentSizeChange={() => {
            if (selectedIsLast) chipScrollRef.current?.scrollToEnd({ animated: false });
          }}>
          {chipGoals.map(({ summary, item }) => {
            const selected = summary.id === goal?.id;
            return (
              <Pressable
                key={summary.id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => selectGoal(summary.id)}
                accessibilityHint="길게 눌러 목표 관리 및 적립"
                onLongPress={() => void manage(item).catch(reportError)}
                style={[styles.chip, selected && styles.chipSelected]}>
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{summary.title}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* key: 목표를 바꾸면 새로 그려서 "달성 계획" 카드 위치(onLayout)를 다시 받는다 */}
        <Notice text={error} />
        {goal && current && content && (params.created === goal.id && !planFocusGoal ? (
          <>
            <SummaryCard
              goal={goal}
              meta={'새 목표 · ' + content.detail.dateLabel}
              segments={[
                { ratio: ratioOf(Math.max(0, goal.saved - cutTotal), goal.target), color: Colors.surface },
                { ratio: ratioOf(cutTotal, goal.target), color: Colors.primary },
              ]}
            />
            <AchievePlanCard
              targetDate={current.targetDate}
              monthly={current.requiredMonthlySaving}
              remaining={current.remainingAmount}
              items={content.appliedTips}
            />
            <RecordsSection records={content.detail.records} />
          </>
        ) : (
          <PresetGoalContent
            key={goal.id}
            goal={goal}
            detail={content.detail}
            monthly={current.requiredMonthlySaving}
            appliedTips={content.appliedTips}
            onOpenSavingTips={openSavingTips}
            onPlanLayout={(y) => onPlanLayout(goal.id, y)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

/** 선택한 목표의 계획과 실제 적립 내역 */
function PresetGoalContent({
  goal,
  detail,
  appliedTips,
  monthly,
  onOpenSavingTips,
  onPlanLayout,
}: {
  goal: GoalSummary;
  detail: GoalDetail;
  /** 절약 탭에서 적용한 방안. 1개 이상이면 "절약 방안을 실천하면" 대신 "달성 계획" 카드 */
  appliedTips: AppliedTip[];
  monthly: number | null;
  onOpenSavingTips: () => void;
  /** "달성 계획" 카드의 스크롤 안 y */
  onPlanLayout: (y: number) => void;
}) {
  const remaining = Math.max(0, goal.target - goal.saved);
  const footer =
    detail.footer === 'monthlyPlanned'
      ? `이번 달 저축 ${won(detail.monthlyPlanned)} 예정`
      : `목표까지 ${won(Math.max(0, goal.target - goal.saved))} 남았어요`;
  return (
    <>
      <SummaryCard
        goal={goal}
        meta={`${goal.isMain ? '대표 목표' : '세부 목표'} · ${detail.dateLabel}`}
        segments={[
          { ratio: ratioOf(goal.saved, goal.target), color: Colors.surface },
          { ratio: ratioOf(detail.monthlyPlanned, goal.target), color: Colors.primary },
        ]}
        footer={footer}
      />
      <ProjectionCard projection={detail.projection} />
      {appliedTips.length > 0 ? (
        <View onLayout={(e) => onPlanLayout(e.nativeEvent.layout.y)}>
          <AchievePlanCard
            targetDate={detail.targetDate}
            monthly={monthly}
            remaining={remaining}
            items={appliedTips}
          />
        </View>
      ) : (
        <SavingPlanCard plan={detail.savingPlan} onPress={onOpenSavingTips} />
      )}
      <RecordsSection records={detail.records} />
    </>
  );
}

// ---------------------------------------------------------------------------
// parts
// ---------------------------------------------------------------------------
function Rich({ parts, strongStyle }: { parts: RichText; strongStyle: object }) {
  return parts.map((p, i) => (
    <Text key={i} style={p.tone === 'strong' ? strongStyle : p.tone === 'blue' ? styles.blueText : undefined}>
      {p.text}
    </Text>
  ));
}

function SummaryCard({
  goal,
  meta,
  segments,
  footer,
}: {
  goal: GoalSummary;
  /** 왼쪽 위 회색 글씨 */
  meta: string;
  /** 링 구간 (12시 방향부터) */
  segments: RingSegment[];
  /** 아래 파란 점 안내 줄. 없으면 숨김 */
  footer?: string;
}) {
  const percent = goal.currentRate ?? Math.round(ratioOf(goal.saved, goal.target) * 100);

  return (
    <View style={styles.darkCard}>
      <View style={styles.darkTopRow}>
        <Text style={styles.darkMeta}>{meta}</Text>
        <View style={styles.dDayPill}>
          <Text style={styles.dDayText}>{dDayLabel(goal.daysLeft)}</Text>
        </View>
      </View>
      <Text style={styles.darkTitle}>{goal.title}</Text>

      <View style={styles.darkBody}>
        <RingChart size={RING_SIZE} thickness={RING_THICKNESS} trackColor={Colors.segmentUsed} segments={segments}>
          <Text style={styles.ringPercent}>{percent}%</Text>
          <Text style={styles.ringLabel}>달성</Text>
        </RingChart>

        <View style={styles.amounts}>
          <Text style={styles.amountLabel}>모은 금액</Text>
          <Text style={styles.amountValue}>{won(goal.saved)}</Text>
          <Text style={[styles.amountLabel, styles.amountLabelGap]}>목표 금액</Text>
          <Text style={styles.amountValue}>{won(goal.target)}</Text>
        </View>
      </View>

      {footer != null && (
        <View style={styles.darkFooter}>
          <View style={styles.blueDot} />
          <Text style={styles.darkFooterText}>{footer}</Text>
        </View>
      )}
    </View>
  );
}

/** "달성 계획" 카드: 새 목표 + 절약 방안을 적용한 기존 목표 */
function AchievePlanCard({
  targetDate,
  monthly,
  remaining,
  items,
}: {
  /** YYYY-MM-DD. 없으면 날짜를 정하라는 안내 */
  targetDate: string | null;
  /** 매달 모을 금액 (날짜가 없으면 null) */
  monthly: number | null;
  /** 목표까지 남은 금액 */
  remaining: number;
  /** 흰 박스 한 줄씩: 제목 + "+금액원/월" */
  items: { id: string; title: string; amount: number }[];
}) {
  const note: RichText =
    targetDate == null || monthly == null
      ? [{ text: '목표 날짜를 정하면 매달 모을 금액을 계산해 드려요.' }]
      : remaining === 0
        ? [{ text: '이번 달에 목표 금액을 모두 채웠어요.' }]
        : [
            { text: '남은 기간 동안 매달 ' },
            { text: won(monthly), tone: 'strong' },
            { text: '씩 모으면 ' },
            { text: shortDotDate(targetDate), tone: 'strong' },
            { text: '까지 남은 ' },
            { text: won(remaining), tone: 'strong' },
            { text: '을 채울 수 있어요.' },
          ];
  const showBadge = targetDate != null && monthly != null && monthly > 0;

  return (
    <View style={styles.grayCard}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>달성 계획</Text>
        {showBadge && (
          <View style={[styles.badge, { backgroundColor: Colors.primarySoft }]}>
            <Text style={[styles.badgeText, { color: Colors.primary }]}>월 {won(monthly)}씩</Text>
          </View>
        )}
      </View>

      <Text style={styles.projectionNote}>
        <Rich parts={note} strongStyle={styles.noteStrong} />
      </Text>

      {items.length > 0 && (
        <View style={styles.cutRows}>
          {items.map((c) => (
            <View key={c.id} style={styles.cutRow}>
              <Icon
                name={{ ios: 'checkmark.circle', android: 'check_circle' }}
                size={18}
                color={Colors.primary}
              />
              <Text style={styles.cutTitle} numberOfLines={1}>
                {c.title}
              </Text>
              <Text style={styles.cutAmount}>+{won(c.amount)}/월</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function ProjectionCard({ projection }: { projection: GoalDetail['projection'] }) {
  const green = projection.badge.tone === 'green';
  return (
    <View style={styles.grayCard}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>이대로 가면</Text>
        <View style={[styles.badge, { backgroundColor: green ? Colors.successBg : Colors.primarySoft }]}>
          <Text style={[styles.badgeText, { color: green ? Colors.successText : Colors.primary }]}>
            {projection.badge.text}
          </Text>
        </View>
      </View>

      {projection.rows.map((row) => (
        <View key={row.label} style={styles.projectionRow}>
          <Text style={styles.projectionLabel}>{row.label}</Text>
          <View style={styles.projectionBar}>
            <ProgressBar ratio={row.ratio} height={10} color={row.tone === 'dark' ? Colors.dark : Colors.primary} />
          </View>
          <Text style={styles.projectionAmount}>{formatNumber(row.amount)}</Text>
        </View>
      ))}

      <Text style={styles.projectionNote}>
        <Rich parts={projection.note} strongStyle={styles.noteStrong} />
      </Text>
    </View>
  );
}

function SavingPlanCard({ plan, onPress }: { plan: GoalDetail['savingPlan']; onPress: () => void }) {
  const fmt = (v: string | number, unit: boolean) => (typeof v === 'number' ? (unit ? won(v) : formatNumber(v)) : v);
  return (
    <View style={styles.blueCard}>
      <Text style={styles.cardTitle}>
        이번 달 계획대로 저축하면{'\n'}
        <Rich parts={plan.headline} strongStyle={styles.cardTitle} />
      </Text>

      <View style={styles.planRows}>
        {plan.rows.map((row) => (
          <View key={row.label} style={styles.planRow}>
            <Text style={styles.planLabel}>{row.label}</Text>
            <Text style={styles.planValue}>
              {fmt(row.from, false)} →{' '}
              <Text style={[styles.planValueStrong, row.toBlue && styles.blueText]}>{fmt(row.to, true)}</Text>
            </Text>
          </View>
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
        <Text style={styles.primaryButtonText}>절약 방안 보기</Text>
      </Pressable>
    </View>
  );
}

function RecordsSection({ records }: { records: GoalDetail['records'] }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>저축 기록</Text>
        <Text style={styles.sectionMeta}>{records.length ? '누적 ' + records.length + '건' : '기록 없음'}</Text>
      </View>
      {records.map((r, i) => (
        <Pressable
          key={r.id}
          onPress={() => void choose(r.title + ' · ' + r.date, [won(r.amount) + ' 적립'])}
          style={[styles.recordRow, i > 0 && styles.recordDivider]}>
          <View style={styles.recordText}>
            <Text style={styles.recordTitle}>{r.title}</Text>
            <Text style={styles.recordDate}>{r.date}</Text>
          </View>
          <Text style={styles.recordAmount}>+{formatNumber(r.amount)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// styles (기준: iPhone 16, 393pt)
// ---------------------------------------------------------------------------
const H_PADDING = 20;
const CARD_PADDING = 20;
const SECTION_GAP = 16;
/** 고정 영역(헤더 + 칩) 아래 흰 여백 */
const FIXED_TOP_BOTTOM = 16;
const RING_SIZE = 100;
const RING_THICKNESS = 11;
/** 마지막 저축 기록 줄이 하단 탭바의 + 버튼에 가리지 않도록 */
const SCROLL_BOTTOM = 48;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  pressed: {
    opacity: 0.7,
  },
  blueText: {
    color: Colors.primary,
  },

  // fixed top (header + chips)
  fixedTop: {
    paddingHorizontal: H_PADDING,
    paddingBottom: FIXED_TOP_BOTTOM, // 칩 아래 흰 여백: 스크롤되는 카드가 칩에서 떨어진 곳에서 잘리게
    alignSelf: 'stretch', // 흰 배경을 화면 좌우 끝까지
    backgroundColor: Colors.surface,
    zIndex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  newGoalButton: {
    height: 30,
    paddingHorizontal: 13,
    borderRadius: 15,
    backgroundColor: Colors.card,
    justifyContent: 'center',
  },
  newGoalText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },

  // scroll
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: H_PADDING,
    paddingTop: SECTION_GAP - FIXED_TOP_BOTTOM, // 칩과 첫 카드 사이 간격 (고정 영역 여백과 합쳐 SECTION_GAP)
    paddingBottom: SCROLL_BOTTOM,
    gap: SECTION_GAP,
  },

  // chips (가로 스크롤: 화면 끝까지 넘어가도록 좌우 여백을 스크롤 안쪽으로)
  chipScroll: {
    marginTop: 4,
    marginHorizontal: -H_PADDING,
    flexGrow: 0,
  },
  chips: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: H_PADDING,
  },
  chip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: Colors.dark,
    borderColor: Colors.dark,
  },
  chipText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  chipTextSelected: {
    fontWeight: '700',
    color: Colors.surface,
  },

  // dark summary card
  darkCard: {
    backgroundColor: Colors.dark,
    borderRadius: 24,
    paddingHorizontal: CARD_PADDING,
    paddingTop: 20,
    paddingBottom: 20,
  },
  darkTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  darkMeta: {
    fontSize: 13,
    color: Colors.darkMuted,
  },
  dDayPill: {
    height: 24,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
  },
  dDayText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  darkTitle: {
    marginTop: 2,
    fontSize: 24,
    fontWeight: '800',
    color: Colors.surface,
    letterSpacing: -0.5,
  },
  darkBody: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingLeft: 5,
  },
  ringPercent: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.surface,
  },
  ringLabel: {
    marginTop: 1,
    fontSize: 11,
    color: Colors.darkMuted,
  },
  amounts: {
    marginLeft: 28,
  },
  amountLabel: {
    fontSize: 12,
    color: Colors.darkMuted,
  },
  amountLabelGap: {
    marginTop: 12,
  },
  amountValue: {
    marginTop: 2,
    fontSize: 19,
    fontWeight: '800',
    color: Colors.surface,
  },
  darkFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginLeft: 133, // 금액 열과 맞춤 (링 왼쪽 여백 + 링 + 간격)
  },
  blueDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    marginRight: 6,
  },
  darkFooterText: {
    flexShrink: 1,
    fontSize: 12,
    color: Colors.darkMuted,
  },

  // common card
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
    color: Colors.text,
  },
  badge: {
    height: 24,
    paddingHorizontal: 12,
    borderRadius: 12,
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // projection card
  grayCard: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: CARD_PADDING,
  },
  projectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 30,
  },
  projectionLabel: {
    width: 51,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  projectionBar: {
    flex: 1,
  },
  projectionAmount: {
    width: 84,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  projectionNote: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
  },
  noteStrong: {
    fontWeight: '800',
    color: Colors.text,
  },

  // saving plan card
  blueCard: {
    backgroundColor: Colors.infoSoft,
    borderRadius: 24,
    padding: CARD_PADDING,
  },
  planRows: {
    marginTop: 14,
    gap: 10,
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  planValue: {
    fontSize: 13,
    color: Colors.text,
  },
  planValueStrong: {
    fontWeight: '800',
  },
  primaryButton: {
    marginTop: 16,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.surface,
  },

  // achieve plan card (새 목표)
  cutRows: {
    marginTop: 14,
    gap: 8,
  },
  cutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    backgroundColor: Colors.surface,
    gap: 10,
  },
  cutTitle: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
  },
  cutAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },

  // sections
  section: {
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionMeta: {
    fontSize: 13,
    color: Colors.textSecondary,
  },

  // records
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 65,
    paddingVertical: 10,
  },
  recordDivider: {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: Colors.divider,
  },
  recordText: {
    flex: 1,
  },
  recordTitle: {
    fontSize: 15,
    color: Colors.text,
  },
  recordDate: {
    marginTop: 3,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  recordAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primary,
  },

});
