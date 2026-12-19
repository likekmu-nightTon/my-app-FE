// 빈 월이 있는 격리된 로컬 백엔드에만 사용한다. 테스트 데이터는 해당 월에 남는다.
const assert = require('node:assert/strict');
const { createApi } = require('../node_modules/.cache/month-test/api/index.js');

async function check(port, month) {
  assert.match(port ?? '', /^[1-9]\d{0,4}$/);
  assert.match(month ?? '', /^\d{4}-(0[1-9]|1[0-2])$/);
  const proxy = require('./check-proxy.cjs');
  await proxy(createApi, port, month, (api) => checkMonthly(api, month, port));
}

async function checkMonthly(api, month, port) {
  const initial = await api.home();
  assert.equal(initial.version, 0, '테스트용으로 비어 있는 월을 선택하세요.');
  assert.equal(initial.plan, null);
  for (const page of await Promise.all([api.finance(), api.records(), api.comparison()])) {
    assert.equal(page.version, 0);
  }
  const sample = await api.sample();
  const draft = await api.draft(sample);
  assert.equal(draft.budgetTotal, 600000);
  assert.deepEqual(draft.budget, sample.budget);
  const plan = await api.savePlan(0, sample);
  assert.equal(plan.version, 1);
  const before = await api.home();
  assert.equal(before.summary.available, 100000);
  assert.equal(before.summary.projectedRate, 60);

  const date = month + '-24';
  const change = { action: 'CREATE', title: '동아리 모임', date, expectedAmount: 120000 };
  const preview = await api.previewEvent(plan.version, change);
  assert.equal(preview.shortfall, 20000);
  assert.ok(preview.options.some((o) => o.code === 'CUT_CAFE'));
  assert.deepEqual(await api.home(), before);
  assert.deepEqual(await api.events(), []);
  const { version, eventId } = await api.saveEvent(plan.version, change, 'CUT_CAFE');
  assert.equal((await api.home()).plan.budget.CAFE, 40000);
  assert.equal((await api.events())[0].actualAmount, null);
  assert.equal((await api.expenses()).length, 0);
  await assert.rejects(api.previewEvent(plan.version, change), { status: 409, code: 'STALE_VERSION' });

  const settlement = await api.previewSettlement(version, eventId, 90000);
  assert.equal(settlement.difference, 30000);
  assert.equal(settlement.options.find((o) => o.code === 'ADD_SAVING').projectedRateAfter, 66);
  const result = await api.settle(version, eventId, 90000, 'ADD_SAVING');
  await assert.rejects(api.settle(version, eventId, 90000, 'ADD_SAVING'), { status: 409, code: 'STALE_VERSION' });
  const { summary } = await api.home();
  assert.equal(summary.currentRate, 40);
  assert.equal(summary.projectedRate, 66);
  assert.equal(summary.actualSpent, 90000);
  const items = await api.expenses();
  assert.equal(items.length, 1);
  assert.equal(items[0].kind, 'EVENT');
  assert.equal(items[0].id, eventId);
  assert.equal(items[0].amount, 90000);
  await api.previewSettlement(result.version, eventId, 0);
  const zero = await api.settle(result.version, eventId, 0, 'NONE');
  const update = { ...change, action: 'UPDATE', eventId, title: '모임 이름 변경' };
  await api.previewEvent(zero.version, update);
  const edited = await api.saveEvent(zero.version, update);
  const [event] = await api.events();
  assert.equal(event.actualAmount, 0);
  assert.equal(event.status, 'SETTLED');
  assert.equal(event.title, update.title);
  assert.equal((await api.expenses()).length, 1);
  const remove = { action: 'DELETE', eventId };
  await api.previewEvent(edited.version, remove);
  const deleted = await api.saveEvent(edited.version, remove);
  assert.deepEqual(await api.events(), []);
  assert.deepEqual(await api.expenses(), []);

  const expense = { date, category: 'CAFE', memo: '커피', amount: 50000 };
  const added = await api.saveExpense(deleted.version, expense);
  assert.equal(added.warnings[0].excess, 10000);
  assert.ok(added.warnings[0].options.some((o) => o.code === 'CUT_FOOD'));
  const adjusted = await api.adjust(added.version, 'CAFE', 'CUT_FOOD');
  assert.deepEqual((await api.home()).warnings, []);
  const changed = await api.saveExpense(adjusted.version, { ...expense, amount: 10000 }, added.expenseId);
  assert.equal((await api.expenses())[0].amount, 10000);
  const cleared = await api.deleteExpense(changed.version, added.expenseId);
  assert.deepEqual(await api.expenses(), []);
  await api.savePlan(cleared.version, { ...(await api.home()).plan, goal: null });
  assert.equal((await api.home()).summary.projectedRate, null);
  await require('./check-finance.cjs')(api, month, port);
  console.log('월 계획 · 일정 · 정산 · 일반 지출 · 버전 충돌 검증 통과');
}

check(...process.argv.slice(2)).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
