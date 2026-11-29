/** AI 마일스톤 생성에 넘기는 값 */
export type MilestoneInput = {
  startDate: Date;
  endDate: Date;
  /** 최종 결과물 (예: "중간 발표") */
  deliverable: string;
  /** 프로젝트 성격 · 개요 */
  overview: string;
};

/** AI가 나눠 준 단계 하나 */
export type GeneratedMilestone = {
  title: string;
  startDate: Date;
  endDate: Date;
};

/** 마일스톤 생성 함수. 결과 화면이 생기면 이 값을 보여줘요 */
export type GenerateMilestones = (
  input: MilestoneInput,
  options: { signal: AbortSignal },
) => Promise<GeneratedMilestone[]>;

/** mock 지연 (ms) */
const MOCK_DELAY = 2000;

/**
 * AI 마일스톤 생성. API가 아직 없어서 지금은 mock(지연 후 기간을 4등분)이에요.
 * signal이 중단되면(취소 · 팝업 닫기) AbortError로 끝나요.
 * TODO: API가 생기면 서버 호출로 바꾸기
 */
export const generateMilestones: GenerateMilestones = (input, { signal }) =>
  new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(() => resolve(splitPeriod(input, 4)), MOCK_DELAY);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });

const DAY = 24 * 60 * 60 * 1000;

/** mock: 기간을 n등분한 단계 */
function splitPeriod({ startDate, endDate }: MilestoneInput, n: number): GeneratedMilestone[] {
  const start = startDate.getTime();
  const days = Math.max(1, Math.round((endDate.getTime() - start) / DAY) + 1);
  return Array.from({ length: n }, (_, i) => ({
    title: `${i + 1}단계`,
    startDate: new Date(start + Math.floor((days * i) / n) * DAY),
    endDate: new Date(start + (Math.floor((days * (i + 1)) / n) - 1) * DAY),
  }));
}
