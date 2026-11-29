// weekOfMonth.ts 테스트. 실행: npm test (Node 내장 테스트 러너, 추가 설치 없음)
// .ts를 바로 불러오려고 Node 22의 타입 지우기 기능을 써요. tsc 검사 대상이 아니도록 .mjs로 둬요.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatWeekOfMonth, getWeekOfMonth } from './weekOfMonth.ts';

/** KST 날짜 → 그날 오전 9시 ISO */
const kst = (date) => `${date}T09:00:00+09:00`;

test('가운데 날짜 기준 예시: 11/11 → 11월 2주차, 12/2 → 12월 1주차', () => {
  assert.equal(formatWeekOfMonth(kst('2026-11-11')), '2026년 11월 2주차');
  assert.equal(formatWeekOfMonth(kst('2026-12-02')), '2026년 12월 1주차');
});

test('그 달 1일이 든 주가 1주차 (주는 일요일 시작)', () => {
  // 2026-11-01은 일요일 → 11/1~7이 1주차, 11/8부터 2주차
  assert.deepEqual(getWeekOfMonth(kst('2026-11-01')), { year: 2026, month: 11, week: 1 });
  assert.deepEqual(getWeekOfMonth(kst('2026-11-07')), { year: 2026, month: 11, week: 1 });
  assert.deepEqual(getWeekOfMonth(kst('2026-11-08')), { year: 2026, month: 11, week: 2 });
  // 2026-12-01은 화요일 → 12/1~5가 1주차, 12/6부터 2주차
  assert.deepEqual(getWeekOfMonth(kst('2026-12-05')), { year: 2026, month: 12, week: 1 });
  assert.deepEqual(getWeekOfMonth(kst('2026-12-06')), { year: 2026, month: 12, week: 2 });
});

test('가운데 날짜를 7일씩 옮기면 (수요일 가운데) 달이 바뀌어도 주차가 빠지거나 겹치지 않음', () => {
  const labels = ['2026-11-25', '2026-12-02', '2026-12-09'].map((d) => formatWeekOfMonth(kst(d)));
  assert.deepEqual(labels, ['2026년 11월 4주차', '2026년 12월 1주차', '2026년 12월 2주차']);
});

test('해가 바뀌는 날짜', () => {
  assert.equal(formatWeekOfMonth(kst('2026-12-31')), '2026년 12월 5주차');
  assert.equal(formatWeekOfMonth(kst('2027-01-01')), '2027년 1월 1주차');
});

test('KST 기준: 한국 자정 직후(UTC로는 전날)도 한국 날짜로 계산', () => {
  // 2026-12-01 00:30 KST = 2026-11-30 15:30 UTC
  assert.deepEqual(getWeekOfMonth('2026-12-01T00:30:00+09:00'), { year: 2026, month: 12, week: 1 });
});
