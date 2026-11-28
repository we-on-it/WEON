import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { MOCK_NOW } from '../../mocks/queries';
import { Home } from '../Home/Home';
import { TeamCreateModal } from './TeamCreateModal';

/** 스토리 "오늘" 고정: 2026-11-11(수) */
const TODAY = new Date(2026, 10, 11);

const FILLED = {
  name: 'UI프로젝트',
  course: 'UI프로젝트 (3-2)',
  startDate: new Date(2026, 10, 18),
  endDate: new Date(2026, 11, 3),
  memberCount: 1,
  color: 'teal',
} as const;

const meta = {
  title: 'TeamCreate/TeamCreateModal',
  component: TeamCreateModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '"새 팀 프로젝트" 만들기 모달 1단계 (팀 정보 입력). 이름 · 수업/소속 · 시작일 · 최종 마감일 · 팀 색이 다 있어야 [다음]이 켜지고, onNext로 값을 넘겨요. 스토리는 "오늘"을 2026-11-11로 고정해요.',
      },
      story: { inline: false, height: '900px' },
    },
  },
  args: {
    open: true,
    onClose: fn(),
    onNext: fn(),
    today: TODAY,
  },
} satisfies Meta<typeof TeamCreateModal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 전부 비어 있어요. [다음] 비활성 */
export const Empty: Story = {
  play: async () => {
    const popup = within(document.body);
    await expect(popup.getByRole('button', { name: '다음' })).toBeDisabled();
  },
};

/** 다 채운 모습. [다음]을 누르면 onNext로 값이 넘어가요 */
export const Filled: Story = {
  args: { initialValues: FILLED },
  play: async ({ args }) => {
    const popup = within(document.body);
    const next = popup.getByRole('button', { name: '다음' });
    await expect(next).toBeEnabled();
    await userEvent.click(next);
    await expect(args.onNext).toHaveBeenCalledWith(FILLED);
  },
};

/**
 * (리뷰용) 최종 마감일 달력이 열린 모습. 시작일(11/18) 이전은 고를 수 없어 회색.
 * 마감일(12/03)이 있는 12월로 열리므로, 회색 날이 보이게 11월로 한 달 넘겨 둬요
 */
export const DatePickerOpen: Story = {
  args: { initialValues: FILLED, defaultEndDateOpen: true },
  play: async () => {
    const page = within(document.body);
    const prev = await page.findByRole('button', { name: '이전 달' });
    await userEvent.click(prev);
    prev.blur(); // 리뷰 스냅샷에 화살표 포커스 링이 남지 않게
    await expect(page.getByRole('button', { name: '2026년 11월 17일 화요일' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};

/** (리뷰용) 홈 화면 위에 모달이 열려 dim이 깔린 모습 */
export const OverHome: Story = {
  render: (args) => (
    <>
      <Home now={MOCK_NOW} />
      <TeamCreateModal {...args} />
    </>
  ),
};
