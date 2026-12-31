import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const m = (o) => calculate({ older: 0, school: 0, infant: 0, ...o }).items[0].value;

test('3歳未満1人 → 月15,000円', () => assert.equal(m({ infant: 1 }), 15000));
test('3歳〜高校生年代1人 → 月10,000円', () => assert.equal(m({ school: 1 }), 10000));
test('3歳未満1人＋小学生1人 → 25,000円（年30万円）', () => {
  const r = calculate({ older: 0, school: 1, infant: 1 });
  assert.equal(r.items[0].value, 25000);
  assert.equal(r.items[1].value, 50000);
  assert.equal(r.items[2].value, 300000);
});
test('第3子以降は30,000円：小学生2人＋3歳未満1人 → 10,000+10,000+30,000', () => {
  assert.equal(m({ school: 2, infant: 1 }), 50000);
});
test('高校卒業後の上の子は人数に数えるが手当は0：大学生1人＋小学生1人＋3歳未満1人 → 10,000+30,000', () => {
  assert.equal(m({ older: 1, school: 1, infant: 1 }), 40000);
});
test('境界：上の子2人＋3歳未満1人 → 第3子として30,000円', () => {
  assert.equal(m({ older: 2, infant: 1 }), 30000);
});
test('異常値：NaN・負数・小数・0人・多すぎ', () => {
  assert.ok(calculate({ older: 0, school: NaN, infant: 1 }).error);
  assert.ok(calculate({ older: 0, school: -1, infant: 1 }).error);
  assert.ok(calculate({ older: 0, school: 1.5, infant: 1 }).error);
  assert.ok(calculate({ older: 2, school: 0, infant: 0 }).error);
  assert.ok(calculate({ older: 0, school: 11, infant: 0 }).error);
});
