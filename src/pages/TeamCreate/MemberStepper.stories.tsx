import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { MemberStepper, type MemberStepperProps } from './MemberStepper';

const meta = {
  title: 'TeamCreate/MemberStepper',
  component: MemberStepper,
  parameters: { layout: 'padded' },
  args: {
    label: '인원 수',
    indicator: 'required',
    value: 1,
    onChange: () => {},
  },
  render: function Render(args: MemberStepperProps) {
    const [value, setValue] = useState(args.value);
    return <MemberStepper {...args} value={value} onChange={setValue} />;
  },
} satisfies Meta<typeof MemberStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 기본 1명 (최소라 [−] 비활성) */
export const Default: Story = {};

/** 값 있음: 4명 */
export const WithValue: Story = {
  args: { value: 4 },
};

/** 끝값: 최대 10명이라 [+] 비활성 (가운데 칸만 늘어나요) */
export const Max: Story = {
  args: { value: 10 },
};
