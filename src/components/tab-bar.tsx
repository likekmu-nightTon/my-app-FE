import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Colors } from '@/constants/colors';

type TabMeta = {
  label: string;
  icon: { ios: 'house.fill' | 'chart.line.uptrend.xyaxis' | 'calendar' | 'target'; android: 'home' | 'trending_up' | 'calendar_month' | 'target' };
};

const TAB_META: Record<string, TabMeta> = {
  index: { label: '홈', icon: { ios: 'house.fill', android: 'home' } },
  savings: { label: '절약', icon: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' } },
  calendar: { label: '캘린더', icon: { ios: 'calendar', android: 'calendar_month' } },
  goals: { label: '목표', icon: { ios: 'target', android: 'target' } },
};

/** safe area 제외한 탭바 높이 */
export const TAB_BAR_HEIGHT = 60;
export const FAB_SIZE = 56;
/** FAB가 탭바 위로 튀어나오는 정도 */
export const FAB_LIFT = 10;

type TabBarProps = BottomTabBarProps & {
  /** 탭(현재 탭 포함)이 눌릴 때마다 호출. 예: + 메뉴 닫기 */
  onAnyTabPress?: () => void;
};

export function TabBar({ state, emitter, navigateToTab, insets, onAnyTabPress }: TabBarProps) {
  const renderTab = (index: number) => {
    const route = state.routes[index];
    if (!route) return null;
    const meta = TAB_META[route.name] ?? { label: route.name, icon: TAB_META.index.icon };
    const focused = state.index === index;
    const color = focused ? Colors.primary : Colors.textSecondary;

    const onPress = () => {
      onAnyTabPress?.();
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };

    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={meta.label}
        style={styles.tab}>
        <Icon name={meta.icon} size={22} color={color} />
        <Text style={[styles.label, { color }]}>{meta.label}</Text>
      </Pressable>
    );
  };

  const half = Math.ceil(state.routes.length / 2);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <View style={styles.row}>
        {state.routes.slice(0, half).map((_, i) => renderTab(i))}
        {/* 가운데 FAB 자리. FAB 자체는 화면 전체 레이어(AddMenuLayer)에 그린다. */}
        <View style={styles.fabSlot} />
        {state.routes.slice(half).map((_, i) => renderTab(half + i))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.divider,
  },
  row: {
    height: TAB_BAR_HEIGHT,
    flexDirection: 'row',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  fabSlot: {
    flex: 1,
  },
});
