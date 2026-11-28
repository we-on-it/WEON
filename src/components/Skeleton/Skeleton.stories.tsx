import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton, SkeletonGroup } from './Skeleton';

const meta = {
  title: 'Components/Skeleton',
  component: Skeleton,
  parameters: {
    docs: {
      description: {
        component:
          '데이터를 불러오는 동안 글자·이미지 자리를 채우는 회색 막대 (시안 없음). 막대는 장식이라 스크린리더에서 숨기고, 화면 단위로 SkeletonGroup으로 감싸 "불러오는 중"을 알려요. 동작 줄이기 설정에서는 반짝임이 멈춰요.',
      },
    },
  },
  args: { width: 200, height: 16, radius: 8, circle: false },
  argTypes: {
    width: { control: 'number' },
    height: { control: 'number' },
    radius: { control: 'number' },
    circle: { control: 'boolean' },
  },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** 모양: 글자 줄 · pill · 원(아바타) */
export const Shapes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <Skeleton width={160} height={16} />
      <Skeleton width={80} height={28} radius="pill" />
      <Skeleton width={32} circle />
    </div>
  ),
};

/** 카드 안 목록 예시 (흰 카드 위) */
export const ListInCard: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <SkeletonGroup label="요청 불러오는 중">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          width: 400,
          padding: 24,
          borderRadius: 32,
          background: 'var(--background-floated)',
        }}
      >
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Skeleton width={32} circle />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
              <Skeleton width="70%" height={16} />
              <Skeleton width="40%" height={12} />
            </div>
          </div>
        ))}
      </div>
    </SkeletonGroup>
  ),
};
