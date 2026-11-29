import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { mockMilestones, type GenerateMilestones } from './generateMilestones';
import { initialGroundRules } from './groundRules';
import { OVERVIEW_MAX_LENGTH, ProjectStartModal } from './ProjectStartModal';

/** 스토리 "오늘" 2026-11-11 기준 팀 (11/11(수) 시작 · 12/3(목) 마감) */
const TEAM = {
  name: 'MIDU',
  startDate: new Date(2026, 10, 11),
  endDate: new Date(2026, 11, 3),
};

const DELIVERABLE = '중간 발표';
const OVERVIEW = 'UXUI 디자인 수업 기말 과제예요. 앱 리디자인을 피그마 프로토타입까지 만들고 12/4에 발표해요.';

/** 스토리용 AI 생성: 끝나지 않아 로딩 화면에 계속 멈춰 있어요 ([취소]하면 중단) */
const pendingGenerate: GenerateMilestones = (_input, { signal }) =>
  new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));

/** 스토리용 AI 생성: 바로 mock 4단계로 끝나요 (결과 화면) */
const instantGenerate: GenerateMilestones = async (input) => mockMilestones(input);

/** 스토리용 AI 생성: 바로 실패해요 (실패 화면) */
const failingGenerate: GenerateMilestones = async () => {
  throw new Error('생성 실패 (스토리)');
};

/** 스토리 "오늘" 고정 */
const TODAY = new Date(2026, 10, 11);

const meta = {
  title: 'ProjectStart/ProjectStartModal',
  component: ProjectStartModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '"시작하기" 팝업. 01 마일스톤 설정(입력 → AI 생성 중 → 결과 확인)에서 [다음]으로 02 그라운드 룰 설정으로 넘어가 [완료]하면 onComplete({ milestones, groundRules })를 부르고 "프로젝트 준비를 마쳤어요" 토스트를 띄워요. [나중에 하기] · X · Esc · dim 클릭은 onClose() (team.id가 있으면 임시 저장).',
      },
      story: { inline: false, height: '900px' },
    },
  },
  args: {
    open: true,
    team: TEAM,
    onClose: fn(),
    generateMilestones: fn(pendingGenerate),
    onComplete: fn(),
    today: TODAY,
  },
} satisfies Meta<typeof ProjectStartModal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 비어 있어요. [다음] 비활성 */
export const Empty: Story = {
  play: async () => {
    const page = within(document.body);
    await expect(page.getByRole('button', { name: '다음' })).toBeDisabled();
    await expect(page.getByText(`0 / ${OVERVIEW_MAX_LENGTH}자`)).toBeVisible();
    await expect(page.getByText('11/11(수)')).toBeVisible();
    await expect(page.getByText('12/3(목)')).toBeVisible();
  },
};

/** 다 채운 모습. [다음] 활성 (누르면 AI 생성 중 화면으로) */
export const Filled: Story = {
  args: { initialValues: { deliverable: DELIVERABLE, overview: OVERVIEW } },
  play: async () => {
    const page = within(document.body);
    await expect(page.getByRole('button', { name: '다음' })).toBeEnabled();
  },
};

/** 개요가 300자를 넘은 모습. 입력은 막지 않고 빨갛게 표시만, [다음] 비활성 */
export const OverLimit: Story = {
  args: {
    initialValues: {
      deliverable: DELIVERABLE,
      overview: (OVERVIEW + ' ').repeat(6).slice(0, OVERVIEW_MAX_LENGTH + 12),
    },
  },
  play: async () => {
    const page = within(document.body);
    await expect(page.getByText(`${OVERVIEW_MAX_LENGTH + 12} / ${OVERVIEW_MAX_LENGTH}자`)).toBeVisible();
    await expect(page.getByText(`${OVERVIEW_MAX_LENGTH}자까지 쓸 수 있어요`)).toBeVisible();
    await expect(page.getByRole('button', { name: '다음' })).toBeDisabled();
  },
};

/**
 * AI 생성 중(로딩). 시작일 11/11 · 마감일 12/3 · 최종 결과물 "중간 발표".
 * 끝나지 않는 생성 함수를 넣어 로딩에 계속 멈춰 있어요 ([취소]를 누르면 입력 화면으로, 입력값 유지)
 */
export const Loading: Story = {
  args: {
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
  },
  play: async ({ args }) => {
    const page = within(document.body);
    await expect(page.getByRole('heading', { name: '프로젝트 단계를 나눠 주세요' })).toBeVisible();
    // 토스트 영역도 status라서 안내 문구로 찾아요
    await expect(page.getByText('프로젝트 설명을 보고 단계를 나누고 있어요').closest('[role="status"]')).toBeTruthy();
    await expect(page.getByRole('button', { name: '다음' })).toBeDisabled();
    // 생성 요청은 화면이 그려진 뒤(effect) 시작돼요
    await waitFor(() =>
      expect(args.generateMilestones).toHaveBeenCalledWith(
        expect.objectContaining({ deliverable: '중간 발표', overview: OVERVIEW }),
        expect.anything(),
      ),
    );
  },
};

/**
 * AI 생성 결과. 11/11(수) ~ 12/3(목) · 최종 결과물 "중간 발표" · 오늘 11/11.
 * 4단계 막대를 끌어 옮기거나(프로젝트 기간 안으로 제한) 이름을 눌러 바꿀 수 있고, [다음]은 고친 단계 목록을 넘겨요.
 * [이전]은 입력 화면으로 돌아가요 (입력값 · 고친 단계 유지. 입력을 그대로 두고 [다음]이면 다시 만들지 않고 결과로)
 */
export const Result: Story = {
  args: {
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
    generateMilestones: fn(instantGenerate),
  },
  play: async () => {
    const page = within(document.body);
    await expect(await page.findByRole('list', { name: '프로젝트 단계' })).toBeVisible();
    await expect(page.getByRole('button', { name: '다음' })).toBeEnabled();
    await expect(page.getByRole('button', { name: '이전' })).toBeVisible();
  },
};

/**
 * 결과 → [이전] → 입력 화면에서 프로젝트 설명을 바꾸고 [다음]: 입력이 바뀌었으니 로딩부터 새로 만들어요
 * (그대로 두고 [다음]이면 다시 만들지 않는 흐름은 FullFlow에서 확인해요)
 */
export const ResultBackAndChange: Story = {
  args: {
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
    generateMilestones: fn(instantGenerate),
  },
  play: async ({ args }) => {
    const page = within(document.body);
    await expect(await page.findByRole('list', { name: '프로젝트 단계' })).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: '이전' }));
    const overview = await page.findByRole('textbox', { name: /프로젝트의 성격이나 개요/ });
    await expect(overview).toHaveValue(OVERVIEW);
    await userEvent.type(overview, ' 중간 발표는 11/25예요.');
    await userEvent.click(page.getByRole('button', { name: '다음' }));
    await waitFor(() => expect(args.generateMilestones).toHaveBeenCalledTimes(2));
    await expect(args.generateMilestones).toHaveBeenLastCalledWith(
      expect.objectContaining({ overview: `${OVERVIEW} 중간 발표는 11/25예요.` }),
      expect.anything(),
    );
    await expect(await page.findByRole('list', { name: '프로젝트 단계' })).toBeVisible();
  },
};

/** 기간이 긴 결과 (최종 마감일 2027-01-31). 하루 칸이 32보다 좁아져 마일스톤 영역 안에서 가로 스크롤 · 월이 바뀌는 칸에 "12월" · "2027년 1월" */
export const ResultLongPeriod: Story = {
  args: {
    team: { ...TEAM, endDate: new Date(2027, 0, 31) },
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
    generateMilestones: fn(instantGenerate),
  },
  play: async () => {
    const page = within(document.body);
    await expect(await page.findByRole('list', { name: '프로젝트 단계' })).toBeVisible();
  },
};

/**
 * 기간 조절 확인용: 막대 양 끝을 끌어 보세요. 왼쪽 끝 = 시작일, 오른쪽 끝 = 마감일 (하루 단위 · 최소 1일 · 프로젝트 기간 안).
 * 가운데를 끌면 막대 전체가 옮겨져요. 키보드는 막대에 포커스하고 ← → = 옮기기, Shift+← → = 마감일 하루씩
 */
export const ResultResize: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '막대 양 끝을 끌어 보세요. 왼쪽 끝 = 시작일, 오른쪽 끝 = 마감일 (하루 단위 · 최소 1일 · 프로젝트 기간 안). 가운데를 끌면 막대 전체가 옮겨져요. 키보드: ← → = 옮기기, Shift+← → = 마감일 하루씩',
      },
    },
  },
  args: {
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
    generateMilestones: fn(instantGenerate),
  },
  play: async () => {
    const page = within(document.body);
    await expect(await page.findByRole('list', { name: '프로젝트 단계' })).toBeVisible();
  },
};

/** 결과 화면에서 막대 하나를 연 다음, 이름 편집 팝오버 안 입력칸이 포커스될 때까지 기다려요 */
const openPopover = async (barIndex: number) => {
  const page = within(document.body);
  const list = await page.findByRole('list', { name: '프로젝트 단계' });
  const bar = within(list).getAllByRole('listitem')[barIndex].querySelector<HTMLElement>('[tabindex]')!;
  await userEvent.click(bar);
  const input = await page.findByRole('textbox', { name: '단계 이름' });
  await waitFor(() => expect(input).toHaveFocus());
  return { page, input };
};

/**
 * 막대를 누르면 이름 편집 팝오버가 막대 바로 아래(모자라면 위)에 떠요. 이 예시는 2번째 막대("유저리서치 (인터뷰)")를 연 상태.
 * 완료 · Enter = 이름 적용(빈 이름이면 완료 비활성), Esc · 바깥 클릭 = 그냥 닫기, 단계 삭제 = 되돌리기 토스트
 */
export const ResultEditName: Story = {
  args: {
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
    generateMilestones: fn(instantGenerate),
  },
  play: async () => {
    const { input } = await openPopover(1);
    await expect(input).toHaveValue('유저리서치 (인터뷰)');
  },
};

/**
 * "+ 새로 만들기"를 누른 직후: 마지막 단계 마감일 다음 날부터 3일(최종 마감일을 넘으면 마감일까지,
 * 마지막 단계가 이미 마감일에 끝나면 마감일 3일 전 ~ 마감일) 막대가 추가되고 바로 이름 편집 팝오버가 떠요 (이름 비어 있음).
 * 이 예시는 마지막 단계가 12/3에 끝나서 12/1 ~ 12/3이에요. 그냥 닫으면(Esc · 바깥 클릭) 새 막대는 지워져요
 */
export const ResultAddMilestone: Story = {
  args: {
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
    generateMilestones: fn(instantGenerate),
  },
  play: async () => {
    const page = within(document.body);
    await userEvent.click(await page.findByRole('button', { name: '새로 만들기' }));
    const input = await page.findByRole('textbox', { name: '단계 이름' });
    await waitFor(() => expect(input).toHaveFocus());
    await expect(input).toHaveValue('');
    await expect(page.getByRole('button', { name: '완료' })).toBeDisabled();
  },
};

/** 단계 삭제 직후: "단계를 삭제했어요" 토스트 + 되돌리기 (원래 자리 · 기간 그대로 복구). 토스트는 3초 뒤 닫혀요 */
export const ResultAfterDelete: Story = {
  args: {
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
    generateMilestones: fn(instantGenerate),
  },
  play: async () => {
    const { page } = await openPopover(1);
    await userEvent.click(page.getByRole('button', { name: '단계 삭제' }));
    await expect(await page.findByText('단계를 삭제했어요')).toBeVisible();
    await expect(page.getByRole('button', { name: '되돌리기' })).toBeVisible();
  },
};

/**
 * 이어서 쓰기: 임시 저장된 단계 목록이 있으면 AI를 다시 부르지 않고 결과 화면이 바로 열려요.
 * (실제로는 team.id로 저장된 걸 읽고, 이 스토리는 draft를 직접 넘겨요. 두 번째 단계 이름 · 기간을 고쳐 둔 상태)
 */
export const ResumeFromDraft: Story = {
  args: {
    draft: {
      step: 'milestone',
      deliverable: '중간 발표',
      overview: OVERVIEW,
      milestones: mockMilestones(TEAM).map((m, i) =>
        i === 1 ? { ...m, title: '인터뷰 5명', endDate: new Date(2026, 10, 24) } : m,
      ),
    },
    generateMilestones: fn(instantGenerate),
  },
  play: async ({ args }) => {
    const page = within(document.body);
    await expect(await page.findByRole('list', { name: '프로젝트 단계' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '프로젝트 단계를 나눠 주세요' })).toBeVisible();
    await expect(args.generateMilestones).not.toHaveBeenCalled();
  },
};

/** 오늘이 기간 중간(12/20)이면 처음 열 때 가로 스크롤이 오늘 쪽으로 맞춰져 있어요 (최종 마감일 2027-01-31) */
export const ResultTodayLater: Story = {
  args: {
    team: { ...TEAM, endDate: new Date(2027, 0, 31) },
    today: new Date(2026, 11, 20),
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
    generateMilestones: fn(instantGenerate),
  },
  play: async () => {
    const page = within(document.body);
    await expect(await page.findByRole('list', { name: '프로젝트 단계' })).toBeVisible();
  },
};

/** 생성 실패: 막대 영역 가운데 "단계를 만들지 못했어요" + [다시 시도] / [직접 만들기], [다음] 비활성 */
export const GenerateError: Story = {
  // 내보내는 이름이 Error면 전역 Error를 가려서 이름만 Error로 보여요
  name: 'Error',
  args: {
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    initialView: 'loading',
    generateMilestones: fn(failingGenerate),
  },
  play: async () => {
    const page = within(document.body);
    await expect(await page.findByRole('alert')).toHaveTextContent('단계를 만들지 못했어요');
    await expect(page.getByRole('button', { name: '다음' })).toBeDisabled();
  },
};

/* ── 02 그라운드 룰 설정 ── */

/** 02부터 여는 임시 저장 내용 (01을 마치고 02에서 닫은 상태) */
const groundRuleDraft = (groundRules = initialGroundRules()) => ({
  step: 'ground-rule' as const,
  deliverable: '중간 발표',
  overview: OVERVIEW,
  milestones: mockMilestones(TEAM),
  groundRules,
});

/** 02 그라운드 룰 기본: 추천 룰 6개 전부 체크 (선택값은 첫 번째). 항목을 누르면 체크가 바뀌고, 문장 중간 선택값은 드롭다운 */
export const GroundRule: Story = {
  args: { draft: groundRuleDraft() },
  play: async () => {
    const page = within(document.body);
    await expect(await page.findByText('6개 선택')).toBeVisible();
    await expect(page.getByRole('button', { name: '완료' })).toBeEnabled();
  },
};

/** 02 "+ 직접 추가"를 누른 상태: 입력칸 + "Enter로 등록". Enter = 체크된 룰로 추가(입력칸은 열린 채), 빈 칸 Enter · Esc · 포커스 빠짐 = 닫기 */
export const GroundRuleAdding: Story = {
  args: { draft: groundRuleDraft(), defaultAddingRule: true },
  play: async () => {
    const page = within(document.body);
    await waitFor(() => expect(page.getByRole('textbox', { name: '직접 추가할 그라운드 룰' })).toHaveFocus());
  },
};

/** 02 1번 룰("연락은 6시간 안에…")의 선택값 드롭다운이 열린 상태. 체크 안 된 룰에서 값을 바꾸면 자동으로 체크돼요 */
export const GroundRuleDropdownOpen: Story = {
  args: { draft: groundRuleDraft(), defaultOpenRuleMenuId: 'reply' },
  play: async () => {
    const page = within(document.body);
    await expect(await page.findByRole('menuitemradio', { name: '6시간' })).toBeChecked();
  },
};

/** 02 선택 0개: "그라운드 룰을 최소 1개 선택해 주세요." 경고 + [완료] 비활성 */
export const GroundRuleEmpty: Story = {
  args: { draft: groundRuleDraft(initialGroundRules().map((r) => ({ ...r, checked: false }))) },
  play: async () => {
    const page = within(document.body);
    await expect(await page.findByRole('alert')).toHaveTextContent('그라운드 룰을 최소 1개 선택해 주세요.');
    await expect(page.getByRole('button', { name: '완료' })).toBeDisabled();
  },
};

/**
 * 흐름: 01 입력 → [다음] → AI 생성 결과 → 1번 단계 이름 수정 → [이전] → 입력 그대로 [다음] → (다시 만들지 않고) 고친 결과 그대로
 * → [다음] → 02 그라운드 룰 → 2번 룰 체크 해제 · 1번 선택값 12시간 · 직접 추가 → [완료].
 * onComplete로 마일스톤과 체크된 룰(완성된 문장)이 넘어가고 "프로젝트 준비를 마쳤어요" 토스트가 떠요
 */
export const FullFlow: Story = {
  args: {
    initialValues: { deliverable: '중간 발표', overview: OVERVIEW },
    generateMilestones: fn(instantGenerate),
  },
  play: async ({ args }) => {
    const page = within(document.body);
    await userEvent.click(page.getByRole('button', { name: '다음' }));
    await expect(await page.findByRole('list', { name: '프로젝트 단계' })).toBeVisible();

    // 결과에서 1번 단계 이름을 고치고 [이전] → 입력값 그대로 [다음]: 다시 만들지 않고 고친 단계 그대로
    const { input } = await openPopover(0);
    await userEvent.clear(input);
    await userEvent.type(input, '주제 정하기{Enter}');
    await expect(await page.findByText('주제 정하기', { exact: true })).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: '이전' }));
    await expect(await page.findByRole('textbox', { name: /최종 결과물/ })).toHaveValue('중간 발표');
    await userEvent.click(page.getByRole('button', { name: '다음' }));
    await expect(await page.findByText('주제 정하기', { exact: true })).toBeVisible();
    await expect(args.generateMilestones).toHaveBeenCalledTimes(1);

    await userEvent.click(page.getByRole('button', { name: '다음' }));
    await expect(await page.findByRole('heading', { name: '팀 그라운드 룰을 정해 주세요' })).toBeVisible();

    await userEvent.click(page.getByText('전까지 중간 진행 상태를 업데이트해요.', { exact: false }));
    await userEvent.click(page.getByRole('button', { name: /연락은 선택값/ }));
    await userEvent.click(await page.findByRole('menuitemradio', { name: '12시간' }));
    await userEvent.click(page.getByRole('button', { name: '직접 추가' }));
    await userEvent.type(
      page.getByRole('textbox', { name: '직접 추가할 그라운드 룰' }),
      '회의록은 돌아가며 써요{Enter}',
    );
    await expect(await page.findByText('6개 선택')).toBeVisible();

    await userEvent.click(page.getByRole('button', { name: '완료' }));
    await expect(args.onComplete).toHaveBeenCalledWith({
      milestones: expect.any(Array),
      groundRules: [
        '연락은 12시간 안에 답장해요. 답장하지 않으면 동의한 것으로 간주해요.',
        '회의에 오지 않을 경우, 2시간 전까지 연락해요.',
        '타인의 의견을 존중하면서 말해요. 의견이 있다면 그 이유나 대안을 함께 제시해요.',
        '감정적으로 대응하지 않고, 건설적인 대안을 제시해요.',
        '맡은 일은 기한 내에 해요. 기간 내에 제출이 어렵다면 2시간 전까지 연락해요.',
        '회의록은 돌아가며 써요',
      ],
    });
    await expect(await page.findByText('프로젝트 준비를 마쳤어요')).toBeVisible();
  },
};
