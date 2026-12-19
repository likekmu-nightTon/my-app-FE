import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Colors } from '@/constants/colors';

// ---------------------------------------------------------------------------
// 추가 일정 흐름에서 함께 쓰는 조각들
// ---------------------------------------------------------------------------

/** "<" + 굵은 제목. 뒤로 가기. */
/** title을 빼면 뒤로가기만 보인다. 헤더 높이는 뒤로가기 버튼(32)이 정하므로 그대로 유지된다. */
export function ScreenHeader({ title }: { title?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <Pressable
        onPress={() => router.back()}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="뒤로 가기"
        style={styles.back}>
        <Icon name={{ ios: 'chevron.left', android: 'chevron_left' }} size={18} color={Colors.text} />
      </Pressable>
      {title ? <Text style={styles.headerTitle}>{title}</Text> : null}
    </View>
  );
}

/** 라디오 선택 카드. 선택: 파란 두꺼운 테두리 + 채운 라디오 */
export function RadioCard({
  selected,
  title,
  description,
  trailing,
  trailingColor,
  onPress,
}: {
  selected: boolean;
  title: string;
  description: string;
  /** 오른쪽 회색 굵은 글씨 (선택) */
  trailing?: string;
  /** 오른쪽 글씨 색 (기본 회색) */
  trailingColor?: ColorValue;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={[styles.radioCard, selected ? styles.radioCardOn : styles.radioCardOff]}>
      <View style={[styles.radio, selected ? styles.radioOn : styles.radioOff]}>
        {selected && <View style={styles.radioDot} />}
      </View>
      <View style={styles.radioText}>
        <Text style={styles.radioTitle}>{title}</Text>
        <Text style={styles.radioDesc}>{description}</Text>
      </View>
      {trailing ? (
        <Text style={[styles.radioTrailing, trailingColor != null && { color: trailingColor }]}>{trailing}</Text>
      ) : null}
    </Pressable>
  );
}

/** 둥근 사각형 체크박스 (절약 화면 추천 방안과 같은 모양). 선택: 파란 채움 + 흰 체크 */
export function Checkbox({ checked }: { checked: boolean }) {
  return (
    <View style={[styles.checkbox, checked && styles.checkboxOn]}>
      {checked && <Icon name={{ ios: 'checkmark', android: 'check' }} size={14} color={Colors.surface} />}
    </View>
  );
}

/** 체크 카드 (절감 방안 화면). 왼쪽 체크박스 + 굵은 제목·회색 설명 + 오른쪽 파란 굵은 금액. 선택: 파란 두꺼운 테두리 */
export function CheckCard({
  checked,
  title,
  description,
  amountText,
  onPress,
}: {
  checked: boolean;
  title: string;
  description: string;
  /** 오른쪽 파란 글씨 (예: "-24,000", "+24,000") */
  amountText: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={[styles.checkCard, checked ? styles.checkCardOn : styles.checkCardOff]}>
      <View style={styles.checkWrap}>
        <Checkbox checked={checked} />
      </View>
      <View style={styles.checkCardText}>
        <Text style={styles.checkCardTitle}>{title}</Text>
        <Text style={styles.checkCardDesc}>{description}</Text>
      </View>
      <Text style={styles.checkCardAmount}>{amountText}</Text>
    </Pressable>
  );
}

/** 구간 막대. 각 구간은 total 대비 비율로 그리고, 남는 부분은 트랙 색. */
export function SegmentBar({
  total,
  segments,
  trackColor,
}: {
  total: number;
  segments: { value: number; color: ColorValue }[];
  /** 남는 부분 색. 기본은 연회색 트랙 */
  trackColor?: ColorValue;
}) {
  return (
    <View style={[styles.bar, trackColor != null && { backgroundColor: trackColor }]}>
      {segments.map((s, i) => (
        <View
          key={i}
          style={{ width: `${total > 0 ? Math.min(100, (s.value / total) * 100) : 0}%`, backgroundColor: s.color }}
        />
      ))}
    </View>
  );
}

/** 결과 화면 위쪽: 원형 아이콘 + 제목 + 부제 */
export function ResultHero({
  tone,
  title,
  subtitle,
}: {
  tone: 'ok' | 'over';
  title: ReactNode;
  subtitle: string;
}) {
  const ok = tone === 'ok';
  return (
    <View style={styles.hero}>
      <View style={[styles.heroCircle, { backgroundColor: ok ? Colors.successSoft : Colors.dangerCircle }]}>
        <Icon
          name={ok ? { ios: 'checkmark', android: 'check' } : { ios: 'exclamationmark.circle', android: 'error' }}
          size={ok ? 28 : 30}
          color={ok ? Colors.primary : Colors.danger}
        />
      </View>
      <Text style={styles.heroTitle}>{title}</Text>
      <Text style={styles.heroSubtitle}>{subtitle}</Text>
    </View>
  );
}

/** 왼쪽 회색 라벨 / 오른쪽 값 한 줄 */
export function StatRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      {children}
    </View>
  );
}

/** 화면 아래 고정 버튼 */
export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.primaryBtn, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={styles.primaryBtnText}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
      <Text style={styles.secondaryBtnText}>{label}</Text>
    </Pressable>
  );
}

/** 화면 아래 고정 버튼 영역 */
export function BottomBar({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>{children}</View>;
}

export const SCREEN_PADDING = 20;

/** 쌓인 추가 일정 화면을 모두 닫고 홈 탭으로 */
export function goHome() {
  if (router.canDismiss()) router.dismissAll();
  router.navigate('/');
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: 12,
    backgroundColor: Colors.surface,
  },
  back: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    marginLeft: 6,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },

  radioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingVertical: 16,
    paddingLeft: 16,
    paddingRight: 16,
    gap: 14,
  },
  radioCardOn: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  radioCardOff: {
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    // 테두리 두께 차이만큼 보정해서 내용 위치를 맞춘다
    margin: 1,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  radioOff: {
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  radioText: {
    flex: 1,
    gap: 4,
  },
  radioTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  radioDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  radioTrailing: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.iconMuted,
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
  checkboxOn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  checkCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 12,
  },
  checkCardOn: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  checkCardOff: {
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    // 테두리 두께 차이만큼 보정
    margin: 1,
  },
  checkWrap: {
    paddingTop: 2,
  },
  checkCardText: {
    flex: 1,
    gap: 6,
  },
  checkCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  checkCardDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  checkCardAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primary,
  },

  bar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: Colors.track,
  },

  hero: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 20,
  },
  heroCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  heroSubtitle: {
    marginTop: 6,
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
  },

  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statLabel: {
    fontSize: 15,
    color: Colors.textSecondary,
  },

  primaryBtn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.surface,
  },
  secondaryBtn: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.85,
  },
  bottomBar: {
    paddingHorizontal: SCREEN_PADDING,
    paddingTop: 12,
    gap: 12,
    backgroundColor: Colors.surface,
  },
});
