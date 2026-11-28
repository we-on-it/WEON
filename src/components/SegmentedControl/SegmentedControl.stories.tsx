import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Icon } from '../Icon/Icon';
import { SegmentedControl } from './SegmentedControl';

const meta = {
  title: 'Components/SegmentedControl',
  component: SegmentedControl,
  args: {
    variant: 'text-only',
    options: [
      { value: 'week', label: '주간' },
      { value: 'month', label: '월간' },
    ],
    value: 'week',
    onValueChange: () => {},
    'aria-label': '캘린더 보기',
  },
  argTypes: {
    options: { control: false },
    value: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          '보기 전환용 세그먼트 컨트롤. variant로 글자만 · 아이콘만 · 아이콘+글자를 고르고, 하나만 선택돼요. ←/→ 키로도 바꿀 수 있어요.',
      },
    },
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 글자만 · 홈 캘린더 주간/월간. 클릭하거나 ←/→ 키로 바꿔 보세요 */
export const TextOnly: Story = {
  render: (args) => {
    const [value, setValue] = useState('week');
    return <SegmentedControl {...args} value={value} onValueChange={setValue} />;
  },
};

/** 아이콘만 · 팀 태스크 칸반/리스트. 글자는 스크린리더 이름으로만 쓰여요 */
export const IconOnly: Story = {
  args: { 'aria-label': '태스크 보기' },
  render: (args) => {
    const [value, setValue] = useState('board');
    return (
      <SegmentedControl
        {...args}
        variant="icon-only"
        options={[
          { value: 'board', label: '칸반 보기', icon: <Icon name="kanban" fill /> },
          { value: 'list', label: '목록 보기', icon: <Icon name="list-bullet" /> },
        ]}
        value={value}
        onValueChange={setValue}
      />
    );
  },
};

/** 아이콘+글자 · 팀 일정 캘린더/타임라인 */
export const IconFirst: Story = {
  args: { 'aria-label': '일정 보기' },
  render: (args) => {
    const [value, setValue] = useState('calendar');
    return (
      <SegmentedControl
        {...args}
        variant="icon-first"
        options={[
          { value: 'calendar', label: '캘린더', icon: <Icon name="calendar" /> },
          { value: 'timeline', label: '타임라인', icon: <Icon name="list-rectangle" /> },
        ]}
        value={value}
        onValueChange={setValue}
      />
    );
  },
};
