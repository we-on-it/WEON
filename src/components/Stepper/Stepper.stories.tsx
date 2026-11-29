import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Stepper, type StepperProps } from './Stepper';

const meta = {
  title: 'Components/Stepper',
  component: Stepper,
  parameters: { layout: 'padded' },
  args: {
    label: '인원 수',
    indicator: 'required',
    value: 1,
    unit: '명',
    min: 1,
    max: 10,
    onChange: () => {},
  },
  render: function Render(args: StepperProps) {
    const [value, setValue] = useState(args.value);
    return <Stepper {...args} value={value} onChange={setValue} />;
  },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 기본: 최소 1명이라 [−] 비활성 */
export const Default: Story = {};

/** 값 있음: 4명 */
export const WithValue: Story = {
  args: { value: 4 },
};

/** 끝값: 최대 10명이라 [+] 비활성 (가운데 칸만 늘어나요) */
export const Max: Story = {
  args: { value: 10 },
};

/** 단위 없이 숫자만 */
export const WithoutUnit: Story = {
  args: { label: '반복 횟수', indicator: undefined, unit: undefined, value: 3, min: 0, max: undefined },
};
