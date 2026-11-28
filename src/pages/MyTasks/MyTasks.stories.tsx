import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppLayout } from '../../components/AppLayout/AppLayout';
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
    onReportProgress: { action: 'reportProgress' },
  },
  decorators: [
    // 실제 화면과 같은 공통 틀(AppLayout) 안에 넣어 보여줘요
    (Story) => (
      <AppLayout
        sidebar={
          <Sidebar
            activeMenu="my-tasks"
            projects={projects}
            userName={user.name}
            avatar={<Avatar initial={user.name[0]} src={user.avatarUrl ?? undefined} />}
          />
        }
      >
        <Story />
      </AppLayout>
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

/** 나에게 온 요청 탭 (Figma 454:18667). 종류별로 거르고, 버튼을 누르거나 ‘모두 읽음’을 누르면 읽음 처리돼요 */
export const Requests: Story = { args: { defaultTab: 'requests' } };
