import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/bottom-sheet';
import { PrimaryButton, RadioCard } from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import type { GoalSummary } from '@/data/mock';
import { goalProgress } from '@/data/income-mock';
import { formatNumber, won } from '@/utils/format';

/** 라디오 "선택 안 함" */
const NO_GOAL = '__none__';

type Props = {
  goals: GoalSummary[];
  visible: boolean;
  /** 입력 화면에서 이미 고른 목표 id (없으면 null) */
  linkedGoalId: string | null;
  /** 입력 화면의 현재 금액 */
  amount: number;
  /** X / 어두운 배경: 아무것도 바꾸지 않고 닫기 */
  onClose: () => void;
  /** "이 목표에 연결하기". 선택 안 함이면 null */
  onConfirm: (goalId: string | null) => void;
};

/** [시트] 연결할 목표. 추가 지출의 "연결할 일정" 시트와 같은 방식 */
export function GoalSheet({ goals, visible, linkedGoalId, amount, onClose, onConfirm }: Props) {
  const initial = linkedGoalId ?? goals.find((g) => g.isMain)?.id ?? NO_GOAL;
  const [draft, setDraft] = useState<string>(initial);

  // 열릴 때마다 선택 상태를 초기화 (렌더 중 이전 값 비교)
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) setDraft(initial);
  }

  const selected = goals.find((g) => g.id === draft);
  const progress = selected ? goalProgress(selected, amount) : null;

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <Text style={styles.title}>연결할 목표</Text>
        <Text style={styles.sub}>진행 중인 저축 목표 · {goals.length}개</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <RadioCard
          selected={draft === NO_GOAL}
          title="선택 안 함"
          description="목표 연결 없이 이번 달 수입만 기록해요"
          onPress={() => setDraft(NO_GOAL)}
        />
        {goals.map((g) => {
          const on = draft === g.id;
          return (
            <RadioCard
              key={g.id}
              selected={on}
              title={g.title}
              description={`목표 ${won(g.target)} · 현재 ${won(g.saved)}`}
              trailing={`${goalProgress(g, 0).before}%`}
              trailingColor={on ? Colors.primary : Colors.textSecondary}
              onPress={() => setDraft(g.id)}
            />
          );
        })}

        {selected && progress && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              {formatNumber(amount)}원을 {selected.title} 목표에 반영하면{'\n'}
              {progress.reached
                ? `달성률이 ${progress.before}% → ${progress.after}%로 목표를 달성해요.`
                : `달성률이 ${progress.before}% → ${progress.after}%로 올라가요.`}
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.button}>
        <PrimaryButton label="이 목표에 연결하기" onPress={() => onConfirm(draft === NO_GOAL ? null : draft)} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 16,
    marginBottom: 12,
    gap: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  sub: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  list: {
    gap: 8,
    paddingBottom: 4,
  },
  notice: {
    marginTop: 4,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
  },
  noticeText: {
    fontSize: 15,
    lineHeight: 21,
    color: Colors.text,
  },
  button: {
    paddingTop: 12,
  },
});
