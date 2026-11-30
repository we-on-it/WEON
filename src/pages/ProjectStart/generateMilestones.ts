import { streamAiTask } from '../../lib/aiTask';
import type { MilestoneType } from '../../mocks/types';
import { parseMilestoneLines } from './milestoneLines';

export { guessMilestoneType } from './milestoneLines';

/** AI 마일스톤 생성에 넘기는 값 */
export type MilestoneInput = {
  startDate: Date;
  endDate: Date;
  /** 최종 결과물 (예: "중간 발표") */
  deliverable: string;
  /** 프로젝트 성격 · 개요 */
  overview: string;
};

/** 단계(마일스톤) 하나. 시작일 · 마감일은 그날 0시 */
export type GeneratedMilestone = {
  id: string;
  title: string;
  /** 마일스톤 유형. AI가 정해 주고, 직접 추가한 단계는 비어 있어요 (저장할 때 이름으로 짐작) */
  type?: MilestoneType;
  startDate: Date;
  endDate: Date;
};

/** 마일스톤 생성 함수 */
export type GenerateMilestones = (
  input: MilestoneInput,
  options: { signal: AbortSignal },
) => Promise<GeneratedMilestone[]>;

/** 'YYYY-MM-DD' (로컬 날짜. toISOString은 UTC라 하루 밀릴 수 있어서 직접 만들어요) */
const toDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * AI 마일스톤 생성. Edge Function ai-task(kind: milestones) → Claude가 프로젝트에 맞게 단계 수 · 이름 · 기간을 정해요.
 * 읽을 수 있는 단계가 하나도 없으면 실패로 끝나요 (화면은 [다시 시도]).
 * signal이 중단되면(취소 · 팝업 닫기) 요청도 멈춰요.
 */
export const generateMilestones: GenerateMilestones = async (input, { signal }) => {
  const text = await streamAiTask(
    'milestones',
    { title: input.deliverable, text: input.overview, start: toDay(input.startDate), end: toDay(input.endDate) },
    () => {},
    signal,
  );
  const steps = parseMilestoneLines(text, input.startDate, input.endDate);
  if (!steps.length) throw new Error('AI로 만들지 못했어요. 다시 시도해 주세요.');
  return steps;
};

/** mock 4단계 (Storybook · 테스트용). 시작일 기준 날짜 수. 끝은 null이면 최종 마감일 */
const MOCK_STEPS: { title: string; type: MilestoneType; from: number; to: number | null }[] = [
  { title: '주제 정하기·자료 조사', type: 'research', from: 0, to: 5 },
  { title: '유저리서치 (인터뷰)', type: 'research', from: 4, to: 11 },
  { title: '인사이트 정리', type: 'production', from: 10, to: 16 },
  { title: '발표 자료 제작', type: 'presentation', from: 15, to: null },
];

/**
 * mock 단계. 프로젝트가 짧으면 최종 마감일 안으로 잘라요.
 * 예) 11/11 ~ 12/3 → 11/11~11/16 · 11/15~11/22 · 11/21~11/27 · 11/26~12/3
 */
export function mockMilestones({
  startDate,
  endDate,
}: Pick<MilestoneInput, 'startDate' | 'endDate'>): GeneratedMilestone[] {
  const day = (offset: number) => new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + offset);
  const last = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  const clamp = (d: Date) => (d > last ? last : d);
  return MOCK_STEPS.map((step, i) => ({
    id: `mock-${i + 1}`,
    title: step.title,
    type: step.type,
    startDate: clamp(day(step.from)),
    endDate: step.to === null ? last : clamp(day(step.to)),
  }));
}
