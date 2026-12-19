// ---------------------------------------------------------------------------
// [새 목표] 화면 mock 데이터. 시연용 기본값. 나중에 백엔드 응답으로 교체한다.
// ---------------------------------------------------------------------------

import { TODAY } from '@/data/calendar-mock';
import { MOCK_HOME } from '@/data/mock';

export const GOAL_CATEGORIES = ['여행', '전자기기', '비상금', '교육 · 자기계발', '쇼핑', '기타'] as const;
export type GoalCategory = (typeof GOAL_CATEGORIES)[number];

export type GoalCutOption = {
  id: string;
  title: string;
  description: string;
  /** 저축 기록에 쓰는 짧은 이름 ("절감 방안 반영 · 배달 줄이기") */
  shortName: string;
  /** 한 달에 목표에 보탤 수 있는 금액 */
  amount: number;
};

export const NEW_GOAL_FORM = {
  today: TODAY,
  /** 이번 달 여유 금액 (공용 mock) */
  spare: MOCK_HOME.spare,
  defaultName: '자격증 취득 · 어학',
  defaultCategory: '교육 · 자기계발' as GoalCategory,
  defaultTarget: 500000,
  defaultFromSpare: 60000,
  defaultDate: '2027-03-31' as string | null,
  cutOptions: [
    { id: 'delivery', title: '배달 주 2회 → 1회', description: '지난달 배달 9회 · 평균 24,000원', shortName: '배달 줄이기', amount: 24000 },
    { id: 'cafe', title: '카페 주 4회 → 2회', description: '공강 시간에 텀블러 들고 다니기', shortName: '카페 줄이기', amount: 8000 },
    { id: 'ott', title: 'OTT 1개 이번 달 일시정지', description: '최근 30일 동안 2회만 시청했어요', shortName: 'OTT 일시정지', amount: 9500 },
  ] satisfies GoalCutOption[],
  defaultSelectedCuts: ['delivery'],
};
