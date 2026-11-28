import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../../components/Avatar/Avatar';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { getCurrentUser, getMyTeams } from '../../mocks/queries';
import { MY_TASKS_TABS, MyTasks } from './MyTasks';

const user = getCurrentUser();
const projects = getMyTeams().map((t) => ({ id: t.id, name: t.name, color: t.accent }));

const meta = {
  title: 'Pages/MyTasks',
  component: MyTasks,
  parameters: { layout: 'fullscreen' },
  args: { defaultTab: 'home' },
  argTypes: {
    defaultTab: { control: 'inline-radio', options: MY_TASKS_TABS },
    onTaskSelect: { action: 'taskSelect' },
    onRequestSelect: { action: 'requestSelect' },
    onCreateTask: { action: 'createTask' },
    onRequestSubmit: { action: 'requestSubmit' },
  },
  decorators: [
    // 앱 레이아웃 흉내: 사이드바(바깥 여백 20) + 본문. 시안 1502px 기준 본문은 left 312 · top 53 · 오른쪽 31
    (Story) => (
      <div style={{ display: 'flex', minWidth: 1280, minHeight: '100vh', background: 'var(--background-default)' }}>
        <div style={{ position: 'sticky', top: 0, height: '100vh', padding: '20px 0 20px 20px', boxSizing: 'border-box', flexShrink: 0 }}>
          <Sidebar
            activeMenu="my-tasks"
            projects={projects}
            userName={user.name}
            avatar={<Avatar initial={user.name[0]} src={user.avatarUrl ?? undefined} />}
          />
        </div>
        <div style={{ flex: 1, minWidth: 0, padding: '53px 31px 40px 97px' }}>
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof MyTasks>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 홈 탭 (Figma 454:18251). 가짜 '오늘'은 2026-11-11(수) 09:00 */
export const Home: Story = {};

/** 나의 일정 탭 (Figma 454:18407). 내 팀 마일스톤을 월간 캘린더에 막대로 보여줘요 */
export const Schedule: Story = { args: { defaultTab: 'schedule' } };

/** 태스크 관리 탭 – 목록 (Figma 454:18124). 우선순위 아이콘·상태 칩을 눌러 바꿀 수 있어요 */
export const TaskManage: Story = { args: { defaultTab: 'manage' } };

/** 시안이 아직 없는 탭은 빈 자리로 보여요 */
export const RequestsPlaceholder: Story = { args: { defaultTab: 'requests' } };
