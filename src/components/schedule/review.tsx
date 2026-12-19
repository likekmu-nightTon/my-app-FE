import { router } from 'expo-router';
import { useTask, Action, Page } from '../month-ui';
import { goHome } from './parts';
import { save, useMonth } from '@/data/month-store';
import { setReview, useReview } from '@/data/review-store';

export function MissingReview() {
  return (
    <Page title="일정">
      <Action label="최신 월 계획 확인하기" onPress={goHome} />
    </Page>
  );
}
export function useScheduleReview() {
  const review = useReview();
  const { data } = useMonth();
  const task = useTask();
  const stale = review && (review.base.month !== data?.month || review.preview.version !== data?.home.version);
  const confirm = () =>
    void task.run(async () => {
      if (!review || stale) return;
      const { base, change, code } = review;
      await save(base, (api, v) => api.saveEvent(v, change, code ?? 'NONE'));
      const date =
        change.action === 'DELETE' ? base.events.find((e) => e.eventId === change.eventId)?.date : change.date;
      if (router.canDismiss()) router.dismissAll();
      router.navigate({ pathname: '/calendar', params: { date: date ?? '', nonce: String(Date.now()) } });
      setReview(null);
    });
  return {
    review,
    confirm,
    disabled: !!stale || task.pending,
    error: task.error || (stale && !task.pending ? '계획이 바뀌었어요. 다시 미리보기해 주세요.' : ''),
  };
}
