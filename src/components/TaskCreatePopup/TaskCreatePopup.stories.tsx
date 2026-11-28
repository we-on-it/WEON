import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { getMyTeams } from '../../mocks/queries';
import { TaskCreatePopup } from './TaskCreatePopup';

const meta = {
  title: 'Components/TaskCreatePopup',
  component: TaskCreatePopup,
  parameters: { layout: 'fullscreen' },
  args: { open: true, onClose: fn(), onCreated: fn() },
} satisfies Meta<typeof TaskCreatePopup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 나의 태스크에서 열 때: 팀부터 골라요 */
export const FromMyTasks: Story = {};

/** 팀 프로젝트 홈에서 열 때: 보고 있는 팀과 지금 기간의 마일스톤이 골라져 있어요 */
export const FromTeamHome: Story = {
  args: { defaultTeamId: getMyTeams()[1]?.id },
};
