import type { MilestoneType } from '../../mocks/types';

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

/** mock 지연 (ms) */
const MOCK_DELAY = 2000;

/**
 * AI 마일스톤 생성. API가 아직 없어서 지금은 지연 후 mock 4단계를 돌려줘요.
 * signal이 중단되면(취소 · 팝업 닫기) signal.reason으로 끝나요.
 * TODO: API가 생기면 이 함수 안쪽만 서버 호출로 바꾸기 (호출하는 쪽은 그대로)
 */
export const generateMilestones: GenerateMilestones = (input, { signal }) =>
  new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(() => resolve(mockMilestones(input)), MOCK_DELAY);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });

/** mock 4단계 (시작일 기준 날짜 수). 끝은 null이면 최종 마감일 */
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

/** 유형이 없는 단계(직접 추가)는 이름으로 짐작해요. 조사·리서치·인터뷰 → 리서치, 발표 → 발표, 나머지 → 제작 */
export function guessMilestoneType(title: string): MilestoneType {
  if (/조사|리서치|인터뷰|research/i.test(title)) return 'research';
  if (/발표|presentation/i.test(title)) return 'presentation';
  return 'production';
}
