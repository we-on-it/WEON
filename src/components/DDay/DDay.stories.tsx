import type { Meta, StoryObj } from '@storybook/react-vite';
import { DDay } from './DDay';

const meta = {
  title: 'Components/DDay',
  component: DDay,
  parameters: {
    docs: {
      description: {
        component: '마감 D-day 표시. D-DAY·D+N은 빨강, D-1·D-2는 노랑, 나머지는 부모 색을 따릅니다. 완료된 태스크는 D-day를 세지 않고 \'완료\'로 보여요.',
      },
    },
  },
  args: {
    days: 0,
  },
  argTypes: {
    days: { control: 'number' },
  },
} satisfies Meta<typeof DDay>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Controls에서 days를 바꿔볼 수 있어요 */
export const Playground: Story = {};

/** 마감 지남·당일(빨강) · 1~2일 전(노랑) · 그 밖(기본색) · 마감 미정 */
export const Tones: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', gap: 16 }}>
      {[-3, -1, 0, 1, 2, 3, 7, null].map((days) => (
        <DDay key={String(days)} days={days} />
      ))}
    </div>
  ),
};
