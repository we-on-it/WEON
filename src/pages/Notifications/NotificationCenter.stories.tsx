import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Avatar } from '../../components/Avatar/Avatar';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { getCurrentUser, getMyTeams } from '../../mocks/queries';
import { NotificationCenter } from './NotificationCenter';
import { getDemoEntries, type NotificationEntry } from './notificationData';

const user = getCurrentUser();
const teams = getMyTeams().map((t) => ({ id: t.id, name: t.name }));

/** '지난 7일 이전 알림 보기'를 보려고 붙인 오래된 알림 */
const olderItems: NotificationEntry[] = [
  {
    id: 'old-1',
    category: 'team',
    team: { id: 't1', name: 'MIDU', accent: 'pink' },
    actor: null,
    message: 'MIDU에서 ‘경쟁 서비스 조사’ 진행 상황 보고를 요청했어요',
    read: true,
    createdAt: '2026-11-01T10:20:00+09:00',
  },
  {
    id: 'old-2',
    category: 'reminder',
    team: { id: 't1', name: 'MIDU', accent: 'pink' },
    actor: null,
    message: '‘설문 문항 정리’ 마감이 지났어요. 마감 연기를 요청할 수 있어요',
    read: true,
    createdAt: '2026-10-30T18:00:00+09:00',
  },
];

const meta = {
  title: 'Pages/Notifications',
  component: NotificationCenter,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '알림센터 (Figma 알림센터). 사이드바는 공통 틀이 그리고, 이 화면은 제목 · 모두 읽음 · 탭(전체 · 리마인드 · 팀 활동 · 공지 변경) · 프로젝트 필터 · 안 읽은 알람만 · 날짜별 목록을 그려요. 알림을 누르면 읽음으로 바뀌어요. 데이터는 시연용 더미(기준 시각 2026-11-11 09:00)입니다.',
      },
    },
  },
  argTypes: {
    onTabChange: { action: 'tabChange' },
    onOpen: { action: 'open' },
    onMarkRead: { action: 'markRead' },
    onOpenSettings: { action: 'openSettings' },
  },
  decorators: [
    (Story) => (
      <AppLayout
        sidebar={
          <Sidebar activeMenu="notifications" projects={teams} userName={user.name} avatar={<Avatar size="medium" initial={user.name[0]} />} />
        }
      >
        <Story />
      </AppLayout>
    ),
  ],
} satisfies Meta<typeof NotificationCenter>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 기본. 오늘 · 어제 · 그 전 날짜로 묶여요 */
export const Default: Story = {};

/** 7일보다 오래된 알림이 있으면 맨 아래 '지난 7일 이전 알림 보기'가 나와요 */
export const WithOlder: Story = {
  args: { items: [...getDemoEntries(), ...olderItems] },
};

/** 알림이 하나도 없을 때 (Figma [EMPTY] 알림센터) */
export const Empty: Story = {
  args: { items: [] },
};
