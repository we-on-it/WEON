import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Avatar } from '../../components/Avatar/Avatar';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { getCurrentUser, getMyTeams } from '../../mocks/queries';
import { Settings } from './Settings';
import { demoEndedProject, getDemoProjects } from './settingsData';

const user = getCurrentUser();
const teams = getMyTeams().map((t) => ({ id: t.id, name: t.name }));

const meta = {
  title: 'Pages/Settings',
  component: Settings,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          '설정 화면 (Figma Setting 섹션). 사이드바는 공통 틀이 그리고, 이 화면은 제목 · 탭(내 정보 · 참여 프로젝트 · 알림 설정 · 계정) · 설정 카드를 그려요. 저장 · 나가기 · 탈퇴는 콜백으로 알려만 줘요. 데이터는 시연용 더미입니다.',
      },
    },
  },
  argTypes: {
    onTabChange: { action: 'tabChange' },
    onSaveProfile: { action: 'saveProfile' },
    onSaveNotifications: { action: 'saveNotifications' },
    onOpenProject: { action: 'openProject' },
    onLeaveProject: { action: 'leaveProject' },
    onCreateProject: { action: 'createProject' },
    onLogout: { action: 'logout' },
    onWithdraw: { action: 'withdraw' },
  },
  decorators: [
    (Story) => (
      <AppLayout
        sidebar={
          <Sidebar activeMenu="settings" projects={teams} userName={user.name} avatar={<Avatar size="medium" initial={user.name[0]} />} />
        }
      >
        <Story />
      </AppLayout>
    ),
  ],
} satisfies Meta<typeof Settings>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 내 정보 (Figma 설정 - 내 정보) */
export const Profile: Story = {};

/** 참여 프로젝트. ⋯ > 프로젝트 나가기를 누르면 목록에서 빠지고 토스트로 되돌릴 수 있어요. 종료된 프로젝트는 예시로 붙였어요 */
export const Projects: Story = {
  args: { tab: 'projects', projects: [...getDemoProjects(), demoEndedProject] },
};

/** 참여 프로젝트가 하나도 없을 때 */
export const ProjectsEmpty: Story = {
  args: { tab: 'projects', projects: [] },
};

/** 알림 설정. 방해 금지를 켜면 시간 선택이 아래에 나와요 */
export const Notifications: Story = {
  args: { tab: 'notifications' },
};

/** 계정. [탈퇴하기]를 누르면 확인 팝업이 열리고, 동의해야 탈퇴 버튼이 켜져요 */
export const Account: Story = {
  args: { tab: 'account' },
};
