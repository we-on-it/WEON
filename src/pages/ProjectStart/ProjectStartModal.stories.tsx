import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import type { GenerateMilestones } from './generateMilestones';
import { OVERVIEW_MAX_LENGTH, ProjectStartModal } from './ProjectStartModal';

/** 스토리 "오늘" 2026-11-11 기준 팀 (11/2(월) 시작 · 12/3(목) 마감) */
const TEAM = {
  name: 'MIDU',
  startDate: new Date(2026, 10, 2),
  endDate: new Date(2026, 11, 3),
};

const DELIVERABLE = '중간 발표';
const OVERVIEW = 'UXUI 디자인 수업 기말 과제예요. 앱 리디자인을 피그마 프로토타입까지 만들고 12/4에 발표해요.';

/** 스토리용 AI 생성: 끝나지 않아 로딩 화면에 계속 멈춰 있어요 (취소하면 중단) */
const pendingGenerate: GenerateMilestones = (_input, { signal }) =>
  new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));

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
    await expect(page.getByText('11/2(월)')).toBeVisible();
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
    team: { name: 'MIDU', startDate: new Date(2026, 10, 11), endDate: new Date(2026, 11, 3) },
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
