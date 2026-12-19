import { useState } from 'react';
import { Text, TextInput, ScrollView, View, Pressable } from 'react-native';
import { BottomSheet } from '@/components/bottom-sheet';
import { Action, Amount, DateField, Notice, ui, useTask } from '@/components/month-ui';
import { PlanButton } from './plan-button';
import { apiFor } from '@/data/month-store';
import { editCategory, labels, priorities, incomeNames } from '@/utils/category';
import { defaultDay } from '@/utils/date';
import { categories, type Goal, type Plan, type Priority } from '@/types/api';

export type Section = 'setup' | 'income' | 'goal' | 'priority';
type Props = {
  month: string;
  value: Plan;
  section: Section;
  onClose: () => void;
  onApply: (draft: Plan, recommended?: boolean) => void;
};

export function SetupSheet({ month, value, section, onClose, onApply }: Props) {
  const [draft, setDraft] = useState(value);
  const { run, pending, error } = useTask();
  const [confirm, setConfirm] = useState(false);

  const goal = draft.goal;
  function updateGoal(fields: Partial<Goal>) {
    if (goal) setDraft({ ...draft, goal: { ...goal, ...fields } });
  }
  const preview = () =>
    void run(async () => {
      const result = await apiFor(month).draft(draft);

      onApply({ ...draft, budget: result.budget }, true);
    });
  return (
    <BottomSheet
      visible
      onClose={() => {
        if (!pending) onClose();
      }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.gap}
        pointerEvents={pending ? 'none' : 'auto'}>
        {section === 'setup' && (
          <>
            <Text style={ui.title}>이번 달 계획 시작하기</Text>
            <Action
              label={confirm ? '입력한 값을 예시로 교체하기' : '예시 계획 불러오기'}
              onPress={() => {
                if (draft !== value && !confirm) {
                  setConfirm(true);
                  return;
                }
                void run(async () => onApply(await apiFor(month).sample()));
              }}
            />
            <Action label="예산 직접 입력" onPress={() => onApply(draft)} />
          </>
        )}
        {(section === 'income' || section === 'setup') && (
          <>
            <Text style={ui.title}>월 수입</Text>
            {(Object.keys(incomeNames) as (keyof typeof incomeNames)[]).map((k) => (
              <Amount
                key={k}
                label={incomeNames[k]}
                value={draft.income[k]}
                onChange={(n) => setDraft({ ...draft, income: { ...draft.income, [k]: n } })}
              />
            ))}
          </>
        )}
        {section === 'goal' && (
          <>
            <Text style={ui.title}>저축 목표</Text>
            {goal ? (
              <>
                <TextInput
                  placeholder="목표 이름"
                  accessibilityLabel="목표 이름"
                  style={ui.input}
                  value={goal.name}
                  onChangeText={(name) => updateGoal({ name })}
                />
                <DateField
                  label="목표일"
                  value={goal.targetDate ?? ''}
                  onChange={(targetDate) => updateGoal({ targetDate })}
                />
                <Amount
                  label="목표 금액"
                  value={goal.targetAmount}
                  onChange={(targetAmount) => updateGoal({ targetAmount })}
                />
                <Amount
                  label="지금까지 모은 금액"
                  value={goal.savedAmount}
                  onChange={(savedAmount) => updateGoal({ savedAmount })}
                />
                <Amount
                  label="이번 달 저축 계획"
                  value={goal.monthlySaving}
                  onChange={(monthlySaving) => updateGoal({ monthlySaving })}
                />
                <Action
                  danger
                  label={confirm ? '목표 삭제 확인' : '목표 삭제'}
                  onPress={() => (confirm ? onApply({ ...draft, goal: null }) : setConfirm(true))}
                />
              </>
            ) : (
              <Action
                label="+ 새 목표"
                onPress={() =>
                  setDraft({
                    ...draft,
                    goal: {
                      name: '',
                      targetAmount: 0,
                      savedAmount: 0,
                      monthlySaving: 0,
                      targetDate: defaultDay(month),
                    },
                  })
                }
              />
            )}
          </>
        )}
        {(section === 'setup' || section === 'priority') && (
          <>
            <Text style={ui.title}>지난달 지출과 우선순위</Text>
            {categories.map((k) => (
              <View key={k} style={ui.gap}>
                <Amount
                  label={labels[k]}
                  value={draft.last[k] ?? 0}
                  onChange={(last) => setDraft(editCategory(draft, k, { last }))}
                />
                <View style={ui.wrap}>
                  {(Object.keys(priorities) as Priority[]).map((p) => (
                    <Pressable
                      key={p}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: (draft.priority[k] ?? 'KEEP') === p }}
                      style={[ui.chip, (draft.priority[k] ?? 'KEEP') === p && ui.active]}
                      onPress={() => setDraft(editCategory(draft, k, { priority: p }))}>
                      <Text style={[ui.label, (draft.priority[k] ?? 'KEEP') === p && ui.white]}>{priorities[p]}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
            <Action label="추천 금액으로 예산 채우기" onPress={preview} />
          </>
        )}
        <Notice text={error} />
        <PlanButton label="계획에 반영하기" disabled={pending} onPress={() => onApply(draft)} />
      </ScrollView>
    </BottomSheet>
  );
}
