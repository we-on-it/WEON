// milestoneLines.ts 테스트. 실행: npm test (Node 내장 테스트 러너, 추가 설치 없음)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMilestoneLines } from './milestoneLines.ts';

const start = new Date(2026, 10, 11); // 11/11
const end = new Date(2026, 11, 3); // 12/3
const day = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
const view = (steps) => steps.map((s) => `${s.title} ${s.type} ${day(s.startDate)}~${day(s.endDate)}`);

test('줄마다 이름 · 유형 · 기간을 읽어요 (단계 수는 AI가 쓴 만큼)', () => {
  const text = [
    '자료 조사 | research | 2026-11-11 | 2026-11-18',
    '프로토타입 제작 | production | 2026-11-17 | 2026-11-28',
    '발표 준비 | presentation | 2026-11-27 | 2026-12-03',
  ].join('\n');
  assert.deepEqual(view(parseMilestoneLines(text, start, end)), [
    '자료 조사 research 11/11~11/18',
    '프로토타입 제작 production 11/17~11/28',
    '발표 준비 presentation 11/27~12/3',
  ]);
});

test('번호 · 기호를 떼고, 읽을 수 없는 줄은 버려요', () => {
  const text = ['단계 목록:', '1. 조사 | research | 2026-11-11 | 2026-11-20', '- 제작 | production | 언젠가 | 2026-12-01', ''].join('\n');
  assert.deepEqual(view(parseMilestoneLines(text, start, end)), ['조사 research 11/11~11/20']);
});

test('기간 밖 날짜는 안으로 맞추고, 거꾸로 쓴 날짜는 바꿔요', () => {
  const text = ['준비 | research | 2026-11-01 | 2026-11-15', '마무리 | presentation | 2026-12-10 | 2026-11-30'].join('\n');
  assert.deepEqual(view(parseMilestoneLines(text, start, end)), ['준비 research 11/11~11/15', '마무리 presentation 11/30~12/3']);
});

test('유형이 틀리면 이름으로 짐작해요', () => {
  const text = '사용자 인터뷰 | design | 2026-11-11 | 2026-11-20';
  assert.equal(parseMilestoneLines(text, start, end)[0].type, 'research');
});

test('아무 단계도 없으면 빈 목록', () => {
  assert.deepEqual(parseMilestoneLines('죄송해요, 만들 수 없어요.', start, end), []);
});
