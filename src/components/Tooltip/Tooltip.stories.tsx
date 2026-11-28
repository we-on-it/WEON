import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tooltip, TOOLTIP_TYPES } from './Tooltip';

const meta = {
  title: 'Components/Tooltip',
  component: Tooltip,
  parameters: {
    docs: {
      description: {
        component: 'Figma Tooltip 컴포넌트. 짧은 안내 말풍선이며 MilestoneBar 밖에서도 재사용합니다.',
      },
    },
  },
  args: { type: 'neutral', text: '11/20 (금) – 11/25 (수)' },
  argTypes: {
    type: { control: 'inline-radio', options: TOOLTIP_TYPES },
    text: { control: 'text' },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Controls에서 type과 text를 바꿔볼 수 있어요 */
export const Playground: Story = {};

/** neutral(기간 안내) · critical(경고) */
export const Types: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16 }}>
      <Tooltip type="neutral" text="11/20 (금) – 11/25 (수)" />
      <Tooltip type="critical" text="최종 마감일(12/3) 뒤로는 옮길 수 없어요" />
    </div>
  ),
};
