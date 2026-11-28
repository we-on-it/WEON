import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { TeamColorPicker, type TeamColorPickerProps } from './TeamColorPicker';

const meta = {
  title: 'TeamCreate/TeamColorPicker',
  component: TeamColorPicker,
  parameters: { layout: 'padded' },
  args: {
    label: '팀 색상',
    indicator: 'required',
    value: null,
    onChange: () => {},
    description: '팀 색상은 개별 설정으로 팀원별로 다르게 보입니다.',
  },
  render: function Render(args: TeamColorPickerProps) {
    const [value, setValue] = useState(args.value);
    return <TeamColorPicker {...args} value={value} onChange={setValue} />;
  },
} satisfies Meta<typeof TeamColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 처음엔 선택 없음 */
export const Default: Story = {};

/** 청록 선택 */
export const WithValue: Story = {
  args: { value: 'teal' },
};

/** 비활성 */
export const Disabled: Story = {
  args: { value: 'teal', disabled: true },
};
