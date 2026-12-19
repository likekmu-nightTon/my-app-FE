import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import {
  BottomBar,
  goHome,
  PrimaryButton,
  SCREEN_PADDING,
  ScreenHeader,
  SegmentBar,
} from '@/components/schedule/parts';
import { Colors } from '@/constants/colors';
import { MOCK_CONFIRMED_PLAN, type ConfirmedParams } from '@/data/spending-mock';
import { formatNumber, won } from '@/utils/format';

export default function ConfirmedPlanScreen() {
  const params = useLocalSearchParams<ConfirmedParams>();
  // TODO: 백엔드 응답으로 교체 (지금은 이미지 값 그대로 mock 고정)
  const data = MOCK_CONFIRMED_PLAN;
  const count = Number(params.count || 0);
  const [leftover, setLeftover] = useState(data.leftoverOptions[0].id);

  const spareBoxes = [
    { label: '계획', value: data.spare.planned, color: Colors.text, highlight: false },
    { label: '초과 후', value: data.spare.afterOver, color: Colors.danger, highlight: false },
    { label: '적용 후', value: data.spare.afterApply, color: Colors.primary, highlight: true },
  ];

  return (
    <View style={styles.screen}>
      <ScreenHeader title="확정된 계획" />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.banner}>
          <Icon name={{ ios: 'checkmark', android: 'check' }} size={18} color={Colors.primary} />
          <Text style={styles.bannerText}>절감 방안 {count}개를 계획에 반영했어요</Text>
        </View>

        <View style={styles.grayCard}>
          <Text style={styles.cardTitle}>남은 {data.remainingDays}일 식비 계획</Text>
          <View style={styles.whiteBox}>
            {data.changes.map((c) => (
              <View key={c.label} style={styles.changeRow}>
                <Text style={styles.changeLabel}>{c.label}</Text>
                <View style={styles.changeValues}>
                  <Text style={styles.before}>{c.before}</Text>
                  <Text style={styles.arrow}>→</Text>
                  <Text style={styles.after}>{c.after}</Text>
                </View>
              </View>
            ))}
          </View>
          <Text style={styles.notice}>{data.notice}</Text>
        </View>

        <View style={styles.grayCard}>
          <Text style={styles.cardTitle}>이번 달 여유 금액</Text>
          <View style={styles.spareRow}>
            {spareBoxes.map((b) => (
              <View key={b.label} style={[styles.spareBox, b.highlight ? styles.spareBoxOn : styles.spareBoxOff]}>
                <Text style={styles.spareLabel}>{b.label}</Text>
                <Text style={[styles.spareValue, { color: b.color }]}>{formatNumber(b.value)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.darkCard}>
          <View style={styles.darkHeader}>
            <Text style={styles.darkTitle}>
              {data.goal.name}까지 D-{data.goal.dDay}
            </Text>
            <Text style={styles.darkMuted}>목표 {won(data.goal.target)}</Text>
          </View>
          <SegmentBar
            total={data.goal.target}
            trackColor={Colors.segmentUsed}
            segments={[
              { value: data.goal.saved, color: Colors.surface },
              { value: data.spare.afterApply, color: Colors.primary },
            ]}
          />
          <View>
            <Text style={styles.budget}>
              여행 예산 {won(data.goal.budget)}
              <Text style={styles.budgetDiff}> (+{formatNumber(data.goal.diff)})</Text>
            </Text>
            <Text style={styles.darkMessage}>{data.goal.message}</Text>
          </View>
        </View>

        <Text style={styles.question}>남은 돈은 어떻게 할까요?</Text>
        <View style={styles.toggleRow}>
          {data.leftoverOptions.map((o) => {
            const on = o.id === leftover;
            return (
              <Pressable
                key={o.id}
                onPress={() => setLeftover(o.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[styles.toggle, on ? styles.toggleOn : styles.toggleOff]}>
                <Text style={[styles.toggleText, on ? styles.toggleTextOn : styles.toggleTextOff]}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <BottomBar>
        <PrimaryButton label="홈으로" onPress={goHome} />
      </BottomBar>
    </View>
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
    paddingBottom: 24,
    gap: 16,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.infoSoft,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bannerText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  grayCard: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: 20,
    gap: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  whiteBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changeLabel: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  changeValues: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  before: {
    fontSize: 14,
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  arrow: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  after: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  notice: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  spareRow: {
    flexDirection: 'row',
    gap: 8,
  },
  spareBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingVertical: 14,
    gap: 6,
  },
  spareBoxOn: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  spareBoxOff: {
    // 강조 박스와 높이를 맞추기 위한 투명 테두리
    borderWidth: 2,
    borderColor: 'transparent',
  },
  spareLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  spareValue: {
    fontSize: 19,
    fontWeight: '800',
  },
  darkCard: {
    backgroundColor: Colors.dark,
    borderRadius: 24,
    padding: 20,
    gap: 16,
  },
  darkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  darkTitle: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: '800',
    color: Colors.surface,
  },
  darkMuted: {
    fontSize: 14,
    color: Colors.darkMuted,
  },
  budget: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.surface,
  },
  budgetDiff: {
    fontSize: 15,
    fontWeight: '400',
    color: Colors.darkMuted,
  },
  darkMessage: {
    marginTop: 6,
    fontSize: 14,
    color: Colors.darkMuted,
  },
  question: {
    marginTop: 8,
    fontSize: 15,
    color: Colors.textSecondary,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: -6,
  },
  toggle: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  toggleOn: {
    borderWidth: 2,
    borderColor: Colors.dark,
  },
  toggleOff: {
    borderWidth: 1,
    borderColor: Colors.chipBorder,
    margin: 1,
  },
  toggleText: {
    fontSize: 15,
  },
  toggleTextOn: {
    fontWeight: '800',
    color: Colors.text,
  },
  toggleTextOff: {
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
