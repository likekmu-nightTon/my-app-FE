import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { createApi, type MonthApi } from '../api';
import { ApiError } from '../api/client';
import type { Home, HistoryItem, MonthEvent, Version } from '../types/api';
import type { Finance, Ledger, Comparison } from '../types/finance';
import { todayKey } from '../utils/date';

export type Snapshot = {
  month: string;
  finance: Finance;
  ledger: Ledger;
  comparison: Comparison[];
  home: Home;
  events: MonthEvent[];
  items: HistoryItem[];
};
type State = {
  month: string;
  data: Snapshot | null;
  busy: boolean;
  loading: boolean;
  error: string | null;
};
let state: State = { month: todayKey().slice(0, 7), data: null, busy: false, loading: false, error: null };
const listeners = new Set<() => void>();
function update(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
const getState = () => state;
export function useMonth() {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function apiFor(month: string) {
  const publicOrigin = process.env.EXPO_PUBLIC_API_URL;
  if (publicOrigin) return createApi(publicOrigin, month);
  // 배포된 웹은 같은 사이트의 /api로 부르고, 호스팅이 백엔드로 전달한다.
  if (!__DEV__ && Platform.OS === 'web') return createApi('', month);
  if (!__DEV__) throw new Error('API 서버 주소가 설정되지 않았어요.');
  // 비공개 주소는 개발 서버에만 두고 앱은 로컬 개발 서버에 요청한다.
  const port = Constants.expoConfig?.hostUri?.match(/:(\d+)$/)?.[1] || '8081';
  return createApi(Platform.OS === 'web' ? '' : 'http://127.0.0.1:' + port, month, true);
}

let sequence = 0;
export async function loadMonth(month = state.month) {
  if (state.busy) return;
  await refresh(month);
}
async function refresh(month: string, afterSave = false) {
  const token = ++sequence;
  update({ month, loading: true, error: null, data: month === state.month ? state.data : null });
  try {
    const api = apiFor(month);
    // 일정·지출 목록에는 버전이 없으므로 묶음 조회 양쪽의 버전까지 비교한다.
    for (let attempt = 0; attempt < 2; attempt++) {
      const home = await api.home();
      const [events, items, ledger, comparison] = await Promise.all([
        api.events(), api.expenses(), api.records(), api.comparison(),
      ]);
      const finance = await api.finance();
      if (sequence !== token) return;
      if ([finance, ledger, comparison].every((page) => page.version === home.version)) {
        update({ data: { month, home, events, items, ledger, finance, comparison: comparison.items }, loading: false });
        return;
      }
    }
    throw new Error('계획이 변경됐어요. 다시 불러와 주세요.');
  } catch (e) {
    if (sequence === token)
      update({
        loading: false,
        error: afterSave
          ? '저장은 완료됐지만 화면을 갱신하지 못했어요. 새로고침해 주세요.'
          : e instanceof Error
            ? e.message
            : '이번 달 데이터를 불러오지 못했어요.',
      });
  }
}

export function messageFor(e: unknown) {
  if (!(e instanceof ApiError)) return e instanceof Error ? e.message : '다시 시도해 주세요.';
  if (e.code === 'STALE_VERSION') return '계획이 변경됐어요. 최신 내용을 확인한 뒤 다시 진행해 주세요.';
  return e.message;
}

export async function requestPreview<T extends Version>(
  base: Snapshot,
  read: (api: MonthApi, version: number) => Promise<T>
) {
  if (
    state.busy ||
    state.loading ||
    state.error ||
    state.month !== base.month ||
    state.data?.home.version !== base.home.version
  )
    throw new Error('최신 월 계획을 확인한 뒤 다시 시도해 주세요.');
  try {
    const result = await read(apiFor(base.month), base.home.version);
    if (result.version !== base.home.version) throw new ApiError('버전을 확인해 주세요.', 'STALE_VERSION', 409);
    if (state.month !== base.month || state.data?.home.version !== result.version)
      throw new Error('계획이 바뀌었어요. 다시 미리보기해 주세요.');
    return result;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 409 || e.status === 404) && state.month === base.month)
      await loadMonth(base.month);
    throw e;
  }
}

// 미리보기나 입력을 시작한 시점의 버전으로만 저장한다. 시간 초과도 자동 재전송하지 않는다.
export async function save<T extends Version>(base: Snapshot, write: (api: MonthApi, version: number) => Promise<T>) {
  if (state.busy || state.loading) throw new Error('처리 중이에요. 잠시 기다려 주세요.');
  if (state.error || state.month !== base.month || state.data?.home.version !== base.home.version)
    throw new Error('월 계획이 바뀌었어요. 최신 데이터를 확인해 주세요.');
  update({ busy: true });
  try {
    const result = await write(apiFor(base.month), base.home.version);
    await refresh(base.month, true);
    return result;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 409 || e.status === 404 || e.code === 'NETWORK')) {
      await refresh(base.month);
      if (e.code === 'NETWORK')
        throw new Error('저장 여부를 확인할 수 없어요. 다시 저장하기 전에 내역을 확인해 주세요.');
    }
    throw e;
  } finally {
    update({ busy: false });
  }
}
