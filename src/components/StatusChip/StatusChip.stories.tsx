import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusChip, TASK_STATUSES } from './StatusChip';

const meta = {
  title: 'Components/StatusChip',
  component: StatusChip,
  args: { status: 'todo', chevron: false },
  argTypes: { status: { control: 'inline-radio', options: TASK_STATUSES } },
} satisfies Meta<typeof StatusChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Figma variant: state 3종 × chevron */
export const All: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, max-content)', gap: 12 }}>
      {TASK_STATUSES.map((s) => <StatusChip key={s} status={s} />)}
      {TASK_STATUSES.map((s) => <StatusChip key={s} status={s} chevron />)}
    </div>
  ),
};
