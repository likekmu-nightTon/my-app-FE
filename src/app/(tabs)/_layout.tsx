import { router, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AddMenuLayer, type AddMenuItemKey } from '@/components/add-menu';
import { TabBar } from '@/components/tab-bar';

export default function TabsLayout() {
  // + 메뉴 열림 상태: 탭 레이아웃 수준에서 관리 → 모든 탭에서 공유
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const closeAddMenu = () => setAddMenuOpen(false);

  // 경로가 바뀌면(탭 이동, 다른 화면으로 push/back 등) 항상 메뉴를 닫는다.
  // effect 대신 렌더 중 이전 값과 비교하는 방식으로 처리 → 한 프레임이라도 열린 채로 그려지지 않음
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setAddMenuOpen(false);
  }

  const handleSelect = (key: AddMenuItemKey) => {
    setAddMenuOpen(false);
    if (key === 'schedule') {
      router.push('/schedule');
      return;
    }
    if (key === 'expense') {
      router.push('/spending');
      return;
    }
    if (key === 'income') {
      router.push('/income');
      return;
    }
    console.log('[add-menu] selected:', key);
  };

  return (
    <View style={styles.root}>
      <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} onAnyTabPress={closeAddMenu} />}>
        <Tabs.Screen name="index" options={{ title: '홈' }} />
        <Tabs.Screen name="savings" options={{ title: '절약' }} />
        <Tabs.Screen name="calendar" options={{ title: '캘린더' }} />
        <Tabs.Screen name="goals" options={{ title: '목표' }} />
      </Tabs>
      <AddMenuLayer
        open={addMenuOpen}
        onToggle={() => setAddMenuOpen((v) => !v)}
        onClose={closeAddMenu}
        onSelect={handleSelect}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
