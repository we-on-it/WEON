import { AppLayout } from '../src/components/AppLayout/AppLayout';
import { Avatar } from '../src/components/Avatar/Avatar';
import { ALL_PROJECTS_ID, Sidebar } from '../src/components/Sidebar/Sidebar';
import { useUrlState } from '../src/lib/useUrlState';
import { notificationHref } from '../src/lib/notificationLink';
import { getCurrentUser, getMyNotifications, getMyTeams, markNotificationsRead, whenNotificationsSaved } from '../src/mocks/queries';
import { NotificationCenter } from '../src/pages/Notifications/NotificationCenter';
import { NOTIFICATION_TABS, toEntry, type NotificationTab } from '../src/pages/Notifications/notificationData';
import { useTeamCreate } from '../src/pages/TeamCreate/useTeamCreate';

const user = getCurrentUser();
const teams = getMyTeams();
const projects = teams.map((t) => ({ id: t.id, name: t.name, color: t.accent }));
const URL_KEYS = ['tab'] as const;
const URL_DEFAULTS = { tab: 'all' };

const openTeam = (id: string) => {
  if (id === ALL_PROJECTS_ID) { window.location.href = '../team-project-all/'; return; }
  const slug = teams.find((t) => t.id === id)?.slug;
  window.location.href = `../team-project-home/${slug ? `?team=${encodeURIComponent(slug)}` : ''}`;
};

// 공통 틀(AppLayout) + 사이드바 + 알림센터 (Storybook Pages/Notifications와 같은 배치)
// 지금 탭을 주소(?tab=…)에 남겨서 새로고침·링크 공유·뒤로 가기가 되게 해요
export function App() {
  const [params, setParams] = useUrlState(URL_KEYS, URL_DEFAULTS);
  const teamCreate = useTeamCreate();
  const tab = (NOTIFICATION_TABS as readonly string[]).includes(params.tab ?? '') ? (params.tab as NotificationTab) : 'all';

  return (
    <AppLayout
      sidebar={
        <Sidebar
          activeMenu="notifications"
          projects={projects}
          userName={user.name}
          avatar={<Avatar size="medium" initial={user.name[0]} src={user.avatarUrl ?? undefined} />}
          onMenuSelect={(menu) => {
            if (menu === 'home') window.location.href = '../';
            if (menu === 'my-tasks') window.location.href = '../my-tasks/';
            if (menu === 'team-project') window.location.href = '../team-project-all/';
            if (menu === 'settings') window.location.href = '../settings/';
          }}
          onProjectSelect={openTeam}
          onProjectCreate={teamCreate.open}
        />
      }
    >
      <NotificationCenter
        items={getMyNotifications().map(toEntry)}
        projects={projects}
        now={new Date().toISOString()}
        tab={tab}
        onTabChange={(next) => setParams({ tab: next })}
        onMarkRead={markNotificationsRead}
        onOpen={(item) => {
          const href = item.source && notificationHref(item.source, 'notifications');
          if (href) void whenNotificationsSaved().then(() => { window.location.href = href; });
        }}
        onOpenSettings={() => { window.location.href = '../settings/?tab=notifications'; }}
      />
      {teamCreate.modal}
    </AppLayout>
  );
}
