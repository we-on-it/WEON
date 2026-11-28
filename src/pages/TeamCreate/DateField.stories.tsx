import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { DateField, type DateFieldProps } from './DateField';

const TODAY = new Date(2026, 10, 11);

const meta = {
  title: 'TeamCreate/DateField',
  component: DateField,
  parameters: { layout: 'padded' },
  args: {
    label: '시작일',
    indicator: 'required',
    value: null,
    onChange: () => {},
    today: TODAY,
  },
  decorators: [
    (Story) => (
      <div style={{ width: 400, minHeight: 420 }}>
        <Story />
      </div>
    ),
  ],
  // 스토리에서도 실제로 골라 볼 수 있게 값은 안에서 관리해요
  render: function Render(args: DateFieldProps) {
    const [value, setValue] = useState(args.value);
    return <DateField {...args} value={value} onChange={setValue} />;
  },
} satisfies Meta<typeof DateField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 값 없음: 오늘 날짜(11/11(수))를 회색으로 */
export const Default: Story = {};

/** 값 있음: 11/18(수) primary */
export const WithValue: Story = {
  args: { value: new Date(2026, 10, 18) },
};

/** 비활성 */
export const Disabled: Story = {
  args: { value: new Date(2026, 10, 18), disabled: true },
};
