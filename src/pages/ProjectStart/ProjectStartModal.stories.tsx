import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { OVERVIEW_MAX_LENGTH, ProjectStartModal } from './ProjectStartModal';

/** 스토리 "오늘" 2026-11-11 기준 팀 (11/2(월) 시작 · 12/3(목) 마감) */
const TEAM = {
  name: 'MIDU',
  startDate: new Date(2026, 10, 2),
  endDate: new Date(2026, 11, 3),
};

const DELIVERABLE = '중간 발표';
const OVERVIEW = 'UXUI 디자인 수업 기말 과제예요. 앱 리디자인을 피그마 프로토타입까지 만들고 12/4에 발표해요.';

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
    onNext: fn(),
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

/** 다 채운 모습. [다음]을 누르면 onNext로 값이 넘어가요 */
export const Filled: Story = {
  args: { initialValues: { deliverable: DELIVERABLE, overview: OVERVIEW } },
  play: async ({ args }) => {
    const page = within(document.body);
    const next = page.getByRole('button', { name: '다음' });
    await expect(next).toBeEnabled();
    await userEvent.click(next);
    await expect(args.onNext).toHaveBeenCalledWith({ deliverable: DELIVERABLE, overview: OVERVIEW });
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
