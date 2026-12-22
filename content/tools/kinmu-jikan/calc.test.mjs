import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const base = { startH: 9, startM: 0, endH: 18, endM: 0, brk: 60, nightBrk: 0 };
const run = (o) => calculate({ ...base, ...o });
const val = (r, label) => r.items.find((i) => i.label === label).value;

test('9:00〜18:00 休憩60分 = 8時間0分、8時間超なし、深夜なし', () => {
  const r = run({});
  assert.equal(r.items[0].value, '8時間0分');
  assert.equal(r.items[1].value, 8);
  assert.equal(val(r, '1日8時間を超えた時間'), '0時間0分');
  assert.equal(val(r, 'うち深夜（22時〜翌5時）の勤務時間'), '0時間0分');
});

test('9:00〜19:30 休憩60分 = 9時間30分、8時間超は1時間30分、休憩は60分以上必要', () => {
  const r = run({ endH: 19, endM: 30 });
  assert.equal(r.items[0].value, '9時間30分');
  assert.equal(val(r, '1日8時間を超えた時間'), '1時間30分');
  assert.equal(val(r, '労働基準法で必要な最低限の休憩'), '60分以上');
});

test('夜勤 22:00〜翌6:00 休憩60分（日中扱い）：実働7時間、深夜は拘束7時間', () => {
  const r = run({ startH: 22, endH: 6, brk: 60 });
  assert.equal(r.items[0].value, '7時間0分');
  assert.equal(val(r, 'うち深夜（22時〜翌5時）の勤務時間'), '7時間0分');
});

test('夜勤で休憩60分すべてが深夜帯なら、深夜は6時間0分', () => {
  const r = run({ startH: 22, endH: 6, brk: 60, nightBrk: 60 });
  assert.equal(val(r, 'うち深夜（22時〜翌5時）の勤務時間'), '6時間0分');
});

test('早朝 4:00〜13:00 休憩60分：深夜（4:00〜5:00）は1時間', () => {
  const r = run({ startH: 4, endH: 13, brk: 60 });
  assert.equal(val(r, 'うち深夜（22時〜翌5時）の勤務時間'), '1時間0分');
});

test('出勤と退勤が同じ時刻なら24時間（翌日扱い）', () => {
  assert.equal(run({ endH: 9, brk: 0 }).items[0].value, '24時間0分');
});

test('6時間ちょうどは休憩不要、6時間1分は45分以上', () => {
  assert.equal(val(run({ endH: 15, brk: 0 }), '労働基準法で必要な最低限の休憩'), '不要（6時間以下）');
  assert.equal(val(run({ endH: 15, endM: 1, brk: 0 }), '労働基準法で必要な最低限の休憩'), '45分以上');
});

test('異常値：休憩が長すぎる・負数・NaN・範囲外はエラー', () => {
  assert.ok(run({ brk: 600 }).error);
  assert.ok(run({ brk: -1 }).error);
  assert.ok(run({ startH: NaN }).error);
  assert.ok(run({ endM: 60 }).error);
  assert.ok(run({ nightBrk: 90 }).error);
  assert.ok(run({ nightBrk: 30 }).error); // 日中勤務で深夜にいないのに休憩を入力
});
