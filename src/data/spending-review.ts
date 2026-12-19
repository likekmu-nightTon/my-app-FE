import type { Snapshot } from './month-store';
import type { MonthEvent, SettlementPreview, Option } from '../types/api';

type Settlement = { base: Snapshot; event: MonthEvent; preview: SettlementPreview };
type Receipt = { base: Snapshot; option: Option; version: number; settlement?: Settlement };
let review: Settlement | undefined;
let receipt: Receipt | undefined;

export function setSettlement(value: Settlement) {
  review = value;
}
export function getSettlement() {
  return review;
}
export function setReceipt(value: Receipt) {
  receipt = value;
}
export function getReceipt() {
  return receipt;
}
