import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../Dropdown/Dropdown';
import { FILTER_BUTTON_SIZES, FILTER_BUTTON_TYPES, FilterButton } from './FilterButton';

const meta = {
  title: 'Components/FilterButton',
  component: FilterButton,
  args: { children: '프로젝트 전체', size: 'medium', type: 'neutral-weak' },
  argTypes: {
    type: { control: 'inline-radio', options: FILTER_BUTTON_TYPES },
    size: { control: 'inline-radio', options: FILTER_BUTTON_SIZES },
  },
} satisfies Meta<typeof FilterButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 마우스를 올리면 hover. 실제로는 DropdownMenu의 trigger로 씁니다 (Components/Dropdown 참고) */
export const Playground: Story = {};

/** Figma state 3종 + applied(필터 적용됨: 검은 배경·흰 글자). open은 DropdownMenu가 붙여 주는 data-state=open으로 표시돼요 */
export const States: Story = {
  render: (args) => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <FilterButton {...args} />
      <FilterButton {...args} data-state="open" />
      <FilterButton {...args} disabled />
      <FilterButton {...args} applied>
        MIDU
      </FilterButton>
      <FilterButton {...args} applied data-state="open">
        MIDU
      </FilterButton>
    </div>
  ),
};

/** type 2종: neutral-weak(기본, 회색 배경) · neutral-ghost(배경 없음, hover·open 때만 연한 배경) */
export const Types: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'max-content repeat(3, max-content)', gap: 16, alignItems: 'center' }}>
      {FILTER_BUTTON_TYPES.map((type) => (
        <div key={type} style={{ display: 'contents' }}>
          <span style={{ fontSize: 12, color: '#6b7280', fontFamily: 'ui-monospace, monospace' }}>{type}</span>
          <FilterButton {...args} type={type} />
          <FilterButton {...args} type={type} data-state="open" />
          <FilterButton {...args} type={type} applied>
            MIDU
          </FilterButton>
        </div>
      ))}
    </div>
  ),
};

/** medium(H 36 · Body2) · large(H 42 · Heading3). 색·모서리·hover·open은 같아요 */
export const Sizes: Story = {
  parameters: { controls: { include: ['children'] } },
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'max-content repeat(2, max-content)', gap: 16, alignItems: 'center' }}>
      {FILTER_BUTTON_SIZES.map((size) => (
        <div key={size} style={{ display: 'contents' }}>
          <span style={{ fontSize: 12, color: '#6b7280', fontFamily: 'ui-monospace, monospace' }}>{size}</span>
          <FilterButton {...args} size={size} />
          <FilterButton {...args} size={size} data-state="open" />
        </div>
      ))}
    </div>
  ),
};

const SCOPES = { all: '전체', team: '팀', personal: '개인' } as const;
type Scope = keyof typeof SCOPES;

/** 실제 사용 예시: 화면 제목 앞의 large 필터 ("전체 ▾ 할 일"). 메뉴 크기는 medium과 같아요 */
export const LargeWithTitle: Story = {
  parameters: { controls: { disable: true } },
  decorators: [
    (Story) => (
      <div style={{ minHeight: 220 }}>
        <Story />
      </div>
    ),
  ],
  render: function Render() {
    const [scope, setScope] = useState<Scope>('all');
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <DropdownMenu trigger={<FilterButton size="large">{SCOPES[scope]}</FilterButton>}>
          <MenuRadioGroup value={scope} onValueChange={(v) => setScope(v as Scope)}>
            {Object.entries(SCOPES).map(([value, label]) => (
              <MenuRadioItem key={value} value={value} label={label} />
            ))}
          </MenuRadioGroup>
        </DropdownMenu>
        <h2 className="typo-heading3" style={{ margin: 0, color: 'var(--foreground-primary)' }}>
          할 일
        </h2>
      </div>
    );
  },
};
