import type { Meta, StoryObj } from '@storybook/react-vite';
import { HomeSkeleton } from './Home/HomeSkeleton';
import { MyTasksSkeleton } from './MyTasks/MyTasksSkeleton';
import { NotificationCenterSkeleton } from './Notifications/NotificationCenterSkeleton';
import { SettingsSkeleton } from './Settings/SettingsSkeleton';
import { TaskDetailSkeleton } from './TaskDetail/TaskDetailSkeleton';
import { TeamProjectHomeSkeleton } from './TeamProjectHome/TeamProjectHomeSkeleton';

/**
 * 화면별 스켈레톤. 각 진입점(main.tsx)이 Supabase에서 데이터를 받는 동안 먼저 그려요.
 * 실제 사이트에서는 금방 지나가니 여기서 모양을 확인해요.
 */
const meta = {
  title: 'Pages/Loading',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = { render: () => <HomeSkeleton /> };
export const MyTasks: Story = { render: () => <MyTasksSkeleton /> };
export const TaskDetail: Story = { render: () => <TaskDetailSkeleton /> };
export const Notifications: Story = { render: () => <NotificationCenterSkeleton /> };
export const TeamProjectHome: Story = { render: () => <TeamProjectHomeSkeleton /> };
export const Settings: Story = { render: () => <SettingsSkeleton /> };
export const SettingsProjects: Story = { render: () => <SettingsSkeleton tab="projects" /> };
export const SettingsNotifications: Story = { render: () => <SettingsSkeleton tab="notifications" /> };
export const SettingsAccount: Story = { render: () => <SettingsSkeleton tab="account" /> };
