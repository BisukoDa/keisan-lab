import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate } from './calc.js';

const add = (startH, startM, h, m, op = 'plus') => calculate({ mode: 'add', startH, startM, h, m, op });
const diff = (startH, startM, endH, endM, brk = 0) => calculate({ mode: 'diff', startH, startM, endH, endM, brk });

test('足し算：9:30 + 1時間45分 = 11:15（同じ日）', () => {
  const r = add(9, 30, 1, 45);
  assert.equal(r.items[0].value, '11:15');
  assert.equal(r.items[1].value, '同じ日');
});

test('足し算：日付またぎ。22:00 + 5時間 = 3:00（1日後）、50時間後は2日後', () => {
  const r = add(22, 0, 5, 0);
  assert.equal(r.items[0].value, '3:00');
  assert.equal(r.items[1].value, '1日後');
  assert.equal(add(10, 0, 50, 0).items[1].value, '2日後');
});

test('引き算：1:00 − 2時間30分 = 22:30（1日前）', () => {
  const r = add(1, 0, 2, 30, 'minus');
  assert.equal(r.items[0].value, '22:30');
  assert.equal(r.items[1].value, '1日前');
});

test('時刻差：9:00〜18:00 休憩60分 = 8時間0分（8.00時間）', () => {
  const r = diff(9, 0, 18, 0, 60);
  assert.equal(r.items[0].value, '8時間0分');
  assert.equal(r.items[1].value, 8);
});

test('時刻差：夜勤 22:00〜翌6:30 休憩45分 = 7時間45分（7.75時間）', () => {
  const r = diff(22, 0, 6, 30, 45);
  assert.equal(r.items[0].value, '7時間45分');
  assert.equal(r.items[1].value, 7.75);
});

test('時刻差：開始と終了が同じなら24時間（翌日扱い）', () => {
  assert.equal(diff(8, 0, 8, 0).items[0].value, '24時間0分');
});

test('10進数への換算：1時間45分 = 1.75時間、20分 = 0.33時間', () => {
  assert.equal(calculate({ mode: 'toDecimal', h: 1, m: 45 }).items[0].value, 1.75);
  assert.equal(calculate({ mode: 'toDecimal', h: 0, m: 20 }).items[0].value, 0.33);
});

test('10進数から換算：7.75時間 = 7時間45分、0.1時間 = 0時間6分', () => {
  assert.equal(calculate({ mode: 'fromDecimal', dec: 7.75 }).items[0].value, '7時間45分');
  assert.equal(calculate({ mode: 'fromDecimal', dec: 0.1 }).items[0].value, '0時間6分');
});

test('異常値：NaN・負数・範囲外・休憩超過はエラー', () => {
  assert.ok(add(NaN, 0, 1, 0).error);
  assert.ok(add(24, 0, 1, 0).error);
  assert.ok(add(9, 60, 1, 0).error);
  assert.ok(add(9, 0, -1, 0).error);
  assert.ok(add(9, 0, NaN, 0).error);
  assert.ok(diff(9, 0, 10, 0, 90).error);
  assert.ok(diff(9, 0, 10, 0, -5).error);
  assert.ok(calculate({ mode: 'fromDecimal', dec: -1 }).error);
  assert.ok(calculate({ mode: 'fromDecimal', dec: NaN }).error);
  assert.ok(calculate({ mode: 'toDecimal', h: 99999, m: 0 }).error);
});
