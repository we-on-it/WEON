import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../Avatar/Avatar';
import { Sidebar } from '../Sidebar/Sidebar';
import { AppLayout } from './AppLayout';

const meta = {
  title: 'Components/AppLayout',
  component: AppLayout,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AppLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 본문 자리를 회색 상자로 표시. 창 폭을 바꿔 보면 본문은 사이드바 옆에 붙은 채 1440까지 늘어나요 */
export const Default: Story = {
  args: {
    sidebar: (
      <Sidebar
        activeMenu="home"
        projects={[
          { id: 't1', name: 'MIDU', color: 'teal' },
          { id: 't3', name: '졸준위', color: 'orange' },
        ]}
        userName="한서윤"
        avatar={<Avatar initial="한" />}
      />
    ),
    children: (
      <div style={{ height: 600, borderRadius: 24, background: 'var(--fill-neutral-weak)', display: 'grid', placeItems: 'center' }}>
        본문 (최대 1440)
      </div>
    ),
  },
};
