import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { SearchField } from './SearchField';

const meta = {
  title: 'Components/SearchField',
  component: SearchField,
  args: { placeholder: '태스크 제목을 검색하세요.' },
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 클릭하면 focus(테두리), 입력하면 has-value(검정 글자) */
export const Playground: Story = {};

/** Figma variant 4종: state(default·focus) × has-value. focus는 autoFocus로 보여줘요 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, max-content)', gap: 16 }}>
      <SearchField {...args} />
      <SearchField {...args} defaultValue="발표" />
      <SearchField {...args} autoFocus />
      <SearchField {...args} defaultValue="발표" />
    </div>
  ),
};

/** 제어 컴포넌트로 쓰는 예 */
export const Controlled: Story = {
  render: function Render(args) {
    const [query, setQuery] = useState('');
    return (
      <div style={{ display: 'grid', gap: 8 }}>
        <SearchField {...args} value={query} onChange={(e) => setQuery(e.target.value)} />
        <span style={{ fontSize: 12, color: '#6b7280' }}>입력값: {query || '(없음)'}</span>
      </div>
    );
  },
};
