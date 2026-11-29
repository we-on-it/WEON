import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { mockMilestones, type GenerateMilestones } from './generateMilestones';
import { OVERVIEW_MAX_LENGTH, ProjectStartModal } from './ProjectStartModal';

/** 스토리 "오늘" 2026-11-11 기준 팀 (11/11(수) 시작 · 12/3(목) 마감) */
const TEAM = {
  name: 'MIDU',
  startDate: new Date(2026, 10, 11),
  endDate: new Date(2026, 11, 3),
};

const DELIVERABLE = '중간 발표';
const OVERVIEW = 'UXUI 디자인 수업 기말 과제예요. 앱 리디자인을 피그마 프로토타입까지 만들고 12/4에 발표해요.';

/** 스토리용 AI 생성: 끝나지 않아 로딩 화면에 계속 멈춰 있어요 (취소하면 중단) */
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
          '"시작하기" 팝업 1단계 (마일스톤 설정 - 프로젝트 정보 입력). 최종 결과물 · 개요(300자 이하)가 다 있어야 [다음]이 켜지고 onNext({ deliverable, overview })를 불러요. [나중에 하기] · X · Esc는 onClose().',
      },
      story: { inline: false, height: '900px' },
    },
  },
  args: {
    open: true,
    team: TEAM,
    onClose: fn(),
    generateMilestones: fn(pendingGenerate),
    onNext: fn(),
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
    await expect(page.getByRole('status')).toHaveTextContent('프로젝트 설명을 보고 단계를 나누고 있어요');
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
 * 4단계 막대를 끌어 옮기거나(프로젝트 기간 안으로 제한) 이름을 눌러 바꿀 수 있고, [다음]은 고친 단계 목록을 넘겨요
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

/**
 * "+ 새로 만들기"를 누른 직후: 마지막 단계 다음 날부터 3일(최종 마감일을 넘으면 마감일까지) 막대가 이름 입력 상태로 추가돼요.
 * Enter로 확정, Esc로 취소(이름 없이 끝내면 막대를 지워요). 이 예시는 마지막 단계가 12/3에 끝나 12/3 하루짜리예요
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
    const input = await page.findByRole('textbox', { name: '마일스톤 이름' });
    await waitFor(() => expect(input).toHaveFocus());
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
