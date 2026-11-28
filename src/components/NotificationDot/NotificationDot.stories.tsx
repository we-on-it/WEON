import type { Meta, StoryObj } from '@storybook/react-vite';
import { NotificationDot } from './NotificationDot';

const meta = {
  title: 'Components/NotificationDot',
  component: NotificationDot,
  parameters: {
    docs: {
      description: {
        component:
          'Figma NotificationDot 컴포넌트. 새 알림 표시 점이며 Avatar 밖에서도 재사용합니다 (사이드바 메뉴 · 탭 등). aria-label로 "새 알림" 같은 설명을 붙이거나, 옆 글자에 개수를 함께 적어 주세요.',
      },
    },
  },
  args: { size: 8, 'aria-label': '새 알림' },
  argTypes: {
    size: { control: { type: 'number', min: 4, max: 16, step: 1 } },
    'aria-label': { control: 'text' },
  },
} satisfies Meta<typeof NotificationDot>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 8×8 · fill critical · 테두리 1px border/weak */
export const Playground: Story = {};

/** Avatar 안에서 쓰는 크기 (6 · 10)와 기본 8 */
export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      {[6, 8, 10].map((size) => (
        <NotificationDot key={size} size={size} />
      ))}
    </div>
  ),
};

/** 메뉴 글자 옆에 붙인 예시. 점은 장식이라 숨기고, 읽을 내용은 글자로 적어요 */
export const NextToLabel: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, color: 'var(--foreground-primary)' }}>
      알림 <span style={{ color: 'var(--foreground-tertiary)' }}>3</span>
      <NotificationDot />
    </div>
  ),
};
