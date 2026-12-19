import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { TAB_BAR_HEIGHT, FAB_LIFT, FAB_SIZE } from '@/components/tab-bar';
import { Colors } from '@/constants/colors';

export type AddMenuItemKey = 'income' | 'expense' | 'schedule';

const MENU_ITEMS: {
  key: AddMenuItemKey;
  label: string;
  icon: { ios: 'arrow.up' | 'arrow.down' | 'calendar'; android: 'arrow_upward' | 'arrow_downward' | 'calendar_month' };
}[] = [
  { key: 'income', label: '추가 수입', icon: { ios: 'arrow.up', android: 'arrow_upward' } },
  { key: 'expense', label: '추가 지출', icon: { ios: 'arrow.down', android: 'arrow_downward' } },
  { key: 'schedule', label: '추가 일정', icon: { ios: 'calendar', android: 'calendar_month' } },
];

const DIM_COLOR = 'rgba(0,0,0,0.35)';
const MENU_GAP_ABOVE_FAB = 20;
const ANIM_DURATION = 160;

type AddMenuLayerProps = {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelect: (key: AddMenuItemKey) => void;
};

/**
 * 화면 전체 크기의 레이어. 가운데 FAB, dim, 메뉴 버튼을 모두 여기에 그린다.
 * (탭바 밖으로 튀어나온 요소도 Android에서 터치를 받을 수 있도록)
 * 탭바 영역은 dim으로 덮지 않으므로 탭바는 그대로 눌린다.
 */
export function AddMenuLayer({ open, onToggle, onClose, onSelect }: AddMenuLayerProps) {
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: ANIM_DURATION,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [open, progress]);

  const tabBarTotalHeight = TAB_BAR_HEIGHT + insets.bottom;
  const fabBottom = tabBarTotalHeight + FAB_LIFT - FAB_SIZE;
  const interactive = open ? 'auto' : 'none';
  const hiddenA11y = {
    accessibilityElementsHidden: !open,
    importantForAccessibility: open ? ('auto' as const) : ('no-hide-descendants' as const),
  };

  return (
    <View style={styles.layer}>
      {/* dim: 탭바 위쪽 전체 */}
      <Animated.View
        {...hiddenA11y}
        style={[styles.dim, { bottom: tabBarTotalHeight, opacity: progress, pointerEvents: interactive }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="메뉴 닫기" />
      </Animated.View>

      {/* 메뉴 버튼 */}
      <Animated.View
        {...hiddenA11y}
        style={[
          styles.menu,
          {
            bottom: tabBarTotalHeight + FAB_LIFT + MENU_GAP_ABOVE_FAB,
            opacity: progress,
            pointerEvents: interactive,
            transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
          },
        ]}>
        {MENU_ITEMS.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            onPress={() => onSelect(item.key)}
            style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
            <View style={styles.pillIcon}>
              <Icon name={item.icon} size={16} color={Colors.primary} />
            </View>
            <Text style={styles.pillLabel}>{item.label}</Text>
          </Pressable>
        ))}
      </Animated.View>

      {/* 가운데 FAB (+ / X) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={open ? '메뉴 닫기' : '추가'}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={({ pressed }) => [
          styles.fab,
          open ? styles.fabOpen : styles.fabClosed,
          { bottom: fabBottom },
          pressed && styles.pressed,
        ]}>
        <Icon
          name={open ? { ios: 'xmark', android: 'close' } : { ios: 'plus', android: 'add' }}
          size={open ? 22 : 26}
          color={Colors.surface}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'box-none',
  },
  dim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: DIM_COLOR,
  },
  menu: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 12,
  },
  pill: {
    width: 150,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    gap: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  pillIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.menuIconBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  fab: {
    position: 'absolute',
    left: '50%',
    marginLeft: -FAB_SIZE / 2,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fabClosed: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
  },
  fabOpen: {
    backgroundColor: Colors.text,
    shadowColor: '#000',
  },
  pressed: {
    opacity: 0.85,
  },
});
