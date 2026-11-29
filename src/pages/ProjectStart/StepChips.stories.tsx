import type { Meta, StoryObj } from '@storybook/react-vite';
import { StepChips } from './StepChips';

const meta = {
  title: 'ProjectStart/StepChips',
  component: StepChips,
  parameters: { layout: 'padded' },
  args: { current: 1 },
  argTypes: { current: { control: 'inline-radio', options: [1, 2] } },
} satisfies Meta<typeof StepChips>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 1단계(마일스톤 설정) 활성 */
export const MilestoneStep: Story = {};

/** 2단계(그라운드 룰 설정) 활성 */
export const GroundRuleStep: Story = {
  args: { current: 2 },
};
