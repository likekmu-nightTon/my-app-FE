import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { Icon } from '@/components/icon';
import { applyPadKey, NumberPad } from '@/components/plan/number-pad';
import { Colors } from '@/constants/colors';

import { formatNumber, won } from '@/utils/format';

const STEP = 10000;
type VariableMeta = { key: string; name: string; lastMonth: number; recommended?: number; spent: number };
const MAX_DIGITS = 13;
const MAX_AMOUNT = 1_000_000_000_000;

type Props = {
  visible: boolean;
  /** 편집할 항목. 닫히는 애니메이션 동안에도 내용을 유지하려고 visible과 따로 받는다 */
  item: VariableMeta | null;
  /** 그 항목의 현재 draft 금액 (열 때 초기값) */
  current: number;
  /** 지금 draft 기준 이번 달 여유 금액 */
  spare: number;
  onClose: () => void;
  onApply: (amount: number) => void;
};

/** [예산 시트] 변동 지출 한 항목의 이번 달 예산 입력 */
export function BudgetSheet({ visible, item, current, spare, onClose, onApply }: Props) {
  const [digits, setDigits] = useState('');

  // 열릴 때마다 그 항목의 현재 draft 금액으로 초기화 (렌더 중 이전 값 비교)
  const openKey = visible && item ? item.key : null;
  const [prevOpenKey, setPrevOpenKey] = useState<string | null>(null);
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (openKey) setDigits(current > 0 ? String(current) : '');
  }

  if (!item) return null;

  const amount = Number(digits || '0');
  const setAmount = (n: number) => {
    const v = Math.max(0, Math.min(MAX_AMOUNT, n));
    setDigits(v > 0 ? String(v) : '');
  };

  const diff = amount - item.lastMonth;
  const compare =
    diff < 0
      ? { text: `지난달보다 ${won(-diff)} 적어요`, color: Colors.primary }
      : diff === 0
        ? { text: '지난달과 같아요', color: Colors.textSecondary }
        : { text: `지난달보다 ${won(diff)} 많아요`, color: Colors.danger };

  const nextSpare = spare - Math.max(amount, item.spent) + Math.max(current, item.spent);
  const worse = nextSpare < spare;

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{item.name} 예산</Text>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="닫기">
          <Icon name={{ ios: 'xmark', android: 'close' }} size={20} color={Colors.text} />
        </Pressable>
      </View>

      <View style={styles.amountRow}>
        <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>
          {formatNumber(amount)}
        </Text>
        <Text style={styles.unit}>원</Text>
      </View>
      <Text style={[styles.compare, { color: compare.color }]}>{compare.text}</Text>

      <View style={styles.quickRow}>
        {item.recommended !== undefined && (
          <QuickPill label="추천 금액" onPress={() => setAmount(item.recommended ?? 0)} />
        )}
        <QuickPill label="지난달 금액" onPress={() => setAmount(item.lastMonth)} />
        <QuickPill label="−1만" onPress={() => setAmount(amount - STEP)} />
        <QuickPill label="+1만" onPress={() => setAmount(amount + STEP)} />
      </View>

      <View style={[styles.info, worse && styles.infoWorse]}>
        <Text style={[styles.infoText, worse && styles.infoTextWorse]}>
          이번 달 여유 금액 {formatNumber(spare)} → {won(nextSpare)}
        </Text>
      </View>

      <NumberPad onKey={(k) => setDigits((d) => applyPadKey(d, k, MAX_DIGITS))} />

      <View style={styles.buttons}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}>
          <Text style={styles.cancelText}>취소</Text>
        </Pressable>
        <Pressable
          disabled={amount > MAX_AMOUNT}
          onPress={() => onApply(amount)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.apply, pressed && styles.pressed]}>
          <Text style={styles.applyText}>적용</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

function QuickPill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
      <Text style={styles.pillText}>{label}</Text>
    </Pressable>
  );
}

// 기준: iPhone 16(393pt). 디자인 px(폰 영역 1169px) / 2.97
const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 22,
    paddingBottom: 6,
    borderBottomWidth: 3,
    borderBottomColor: Colors.primary,
  },
  amount: {
    flexShrink: 1,
    fontSize: 40,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  unit: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  compare: {
    marginTop: 10,
    alignSelf: 'flex-end',
    fontSize: 14,
    fontWeight: '600',
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 18,
  },
  pill: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  info: {
    marginTop: 16,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: Colors.infoSoft,
  },
  infoWorse: {
    backgroundColor: Colors.dangerSoft,
  },
  infoText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
  infoTextWorse: {
    color: Colors.danger,
  },
  buttons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  cancel: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  apply: {
    flex: 2,
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.surface,
  },
  pressed: {
    opacity: 0.8,
  },
});
