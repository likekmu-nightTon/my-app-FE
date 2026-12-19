import { useEffect } from 'react';
import { AppState } from 'react-native';
import { loadMonth } from '@/data/month-store';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Colors } from '@/constants/colors';

/**
 * 루트: Stack
 * - (tabs): 하단 탭바 + 가운데 + 메뉴가 있는 탭 화면들
 * - schedule/*: 탭바 없이 위에 쌓이는 추가 일정 흐름
 * - spending/*: 탭바 없이 위에 쌓이는 추가 지출 흐름
 * - income/*: 탭바 없이 위에 쌓이는 추가 수입 흐름
 * - record: 탭바 없이 위에 쌓이는 내역 화면
 * - plan/*: 탭바 없이 위에 쌓이는 지출 계획 흐름
 * - goal/new: 탭바 없이 위에 쌓이는 새 목표 추가 화면
 */
export default function RootLayout() {
  useEffect(() => {
    void loadMonth();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void loadMonth();
    });
    return () => subscription.remove();
  }, []);
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.surface } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="schedule/index" />
        <Stack.Screen name="schedule/result-a" />
        <Stack.Screen name="schedule/result-b" />
        <Stack.Screen name="schedule/changed-plan" />
        <Stack.Screen name="spending/index" />
        <Stack.Screen name="spending/over-budget" />
        <Stack.Screen name="spending/cut-plan" />
        <Stack.Screen name="spending/confirmed" />
        <Stack.Screen name="income/index" />
        <Stack.Screen name="income/result" />
        <Stack.Screen name="record/index" />
        <Stack.Screen name="plan/index" />
        <Stack.Screen name="plan/add-fixed" />
        <Stack.Screen name="goal/new" />
      </Stack>
    </>
  );
}
