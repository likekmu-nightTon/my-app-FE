const assert = require('node:assert/strict');
const { createApi } = require('../node_modules/.cache/month-test/api/index.js');
const { distribute, fundingOptions } = require('../node_modules/.cache/month-test/data/adjustments.js');
const { planTotals } = require('../node_modules/.cache/month-test/data/plan-store.js');

// check-api.cjs에서 테스트용 월만 넘겨받는다. 원격 서버나 계정 인증을 사용하지 않는다.
module.exports = async function checkFinance(api, month, port) {
  const date = month + '-11';
  let v = (await api.home()).version;
  async function save(action) {
    const result = await action(v);
    assert.equal(result.version, v + 1);
    v = result.version;
    return result.targetId;
  }
  const sample = await api.sample();
  sample.last.SOCIAL = 30000;
  sample.priority.SOCIAL = 'REDUCE';
  sample.budget.SOCIAL = 10000;
  await save((n) => api.savePlan(n, sample));
  const main = (await api.goals()).items[0].goalId;
  const goal = { category: 'TRAVEL', name: '여행', targetDate: null, targetAmount: 500000 };
  const temp = await save((n) => api.createGoal(n, goal));
  await save((n) => api.updateGoal(n, temp, { ...goal, name: '새 여행' }));
  await save((n) => api.setPrimary(n, temp));
  assert.equal((await api.goal(temp)).item.primary, true);
  await save((n) => api.setPrimary(n, main));
  await save((n) => api.deleteGoal(n, temp));
  const id = await save((n) => api.createGoal(n, { ...goal, fromSpare: 5000 }));
  const income = { category: 'PART_TIME', name: '추가 급여', date, amount: 30000, goalId: id };
  const before = (await api.home()).summary;
  const pay = await save((n) => api.saveIncome(n, income));
  assert.equal((await api.incomes()).items[0].goalId, id);
  assert.equal((await api.home()).summary.available, before.available);
  assert.equal((await api.goal(id)).item.savedAmount, 35000);
  assert.equal((await api.records('INCOME')).incomeTotal, before.incomeTotal + income.amount);
  await save((n) => api.saveIncome(n, { ...income, goalId: null }, pay));
  assert.equal((await api.goal(id)).item.savedAmount, 5000);
  await save((n) => api.deleteIncome(n, pay));
  assert.deepEqual((await api.records()).items, []);

  const fixed = { category: 'TRANSPORT', name: '정기권', cycle: 'WEEKLY', amount: 10000, payDay: 0, includedInBudget: true };
  const fixedId = await save((n) => api.saveFixed(n, fixed));
  assert.equal((await api.home()).summary.available, before.available);
  assert.equal((await api.fixedExpenses()).items[0].monthlyAmount, 40000);
  await save((n) => api.saveFixed(n, { ...fixed, cycle: 'YEARLY', payMonth: 3, payDay: 1, amount: 120000 }, fixedId));
  assert.equal((await api.finance()).totals.fixedCost, 10000);
  await save((n) => api.deleteFixed(n, fixedId));
  const { tipId, amount, category } = (await api.tips()).items.find((t) => t.category === 'FOOD');
  await save((n) => api.applyTips(n, id, [{ tipId, amount, category }]));
  await save((n) => api.deposit(n, id, { fromSpare: 1000 }));
  assert.equal((await api.history(id)).items.length, 3);
  assert.equal((await api.comparison()).items.length, 8);
  assert.equal((await api.goal(main)).item.savedAmount, 200000);

  const event = { action: 'CREATE', date, title: '모임', category: 'SOCIAL', expectedAmount: null, startTime: '19:30' };
  assert.equal((await api.previewEvent(v, event)).status, 'UNESTIMATED');
  const { eventId } = await api.saveEvent(v++, event);
  const edit = { ...event, action: 'UPDATE', eventId, expectedAmount: 15000 };
  assert.equal((await api.previewEvent(v, edit)).categoryImpact.categoryShortfall, 5000);
  await api.saveEvent(v++, edit, 'USE_AVAILABLE');
  assert.equal((await api.events())[0].startTime, '19:30');
  await api.settle(v++, eventId, 12000, 'NONE');
  assert.equal((await api.records('EXPENSE')).items[0].category, 'SOCIAL');
  const base = { home: await api.home(), finance: await api.finance(), events: await api.events() };
  assert.equal(planTotals(base.home.plan, base).spare, base.home.summary.available);
  const updated = await api.saveExpense(v++, { date, amount: 80000, memo: '지출', category: 'CAFE' });
  const w = updated.warnings.find((it) => it.category === 'CAFE');
  const options = fundingOptions({ home: await api.home() }, w).filter((o) => ['CUT_FOOD', 'CUT_SHOPPING'].includes(o.code));
  assert.deepEqual(distribute(w, options, false).allocations.map((a) => a.amount), [10000, 10000]);
  const all = distribute(w, options, true);
  const split = await api.split(v++, w.category, all.allocations, { type: 'GOAL', goalId: id });
  assert.equal(split.leftoverAmount, 20000);
  assert.equal((await api.home()).warnings.length, 0);
  await assert.rejects(api.deposit(v - 1, id, { fromSpare: 1 }), { code: 'STALE_VERSION' });
  await save((n) => api.setAutoSaving(n, id));
  assert.equal((await api.autoSaving()).item.enabled, true);
  if (month < new Date().toISOString().slice(0, 7)) {
    await save((n) => api.executeAutoSaving(n));
    assert.equal((await api.executeAutoSaving(v)).version, v);
  }
  const unsafe = createApi('http://127.0.0.1:' + port, month);
  await assert.rejects(unsafe.calendar('mock'), /HTTPS/);
  console.log('추가 수입 · 고정비 · 누적 목표 · 절약 · 일정 · 분할 배분 · 자동 저축 검증 통과');
};
