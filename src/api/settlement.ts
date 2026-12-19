import type { EventResult, SettlementPreview } from '../types/api';
import type { RequestMonth } from './client';

const path = (id: number) => '/events/' + id + '/settlement';
export const settlementApi = (call: RequestMonth) => ({
  previewSettlement: (version: number, id: number, actualAmount: number) =>
    call<SettlementPreview>(path(id) + '/preview', { method: 'POST', version, body: { actualAmount } }),
  settle: (version: number, id: number, actualAmount: number, optionCode: string) =>
    call<EventResult & { status: 'SETTLED'; actualAmount: number }>(path(id), {
      method: 'PUT',
      version,
      body: { actualAmount, optionCode },
    }),
});
