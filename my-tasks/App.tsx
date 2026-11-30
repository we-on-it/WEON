import { AppLayout } from '../src/components/AppLayout/AppLayout';
import { Avatar } from '../src/components/Avatar/Avatar';
import { ALL_PROJECTS_ID, Sidebar } from '../src/components/Sidebar/Sidebar';
import { useState } from 'react';
import { TaskCreatePopup } from '../src/components/TaskCreatePopup/TaskCreatePopup';
import { useUrlState } from '../src/lib/useUrlState';
import { notificationHref } from '../src/lib/notificationLink';
import { getCurrentUser, getMyRequests, getMyTeams, whenNotificationsSaved } from '../src/mocks/queries';
import { useTeamCreate } from '../src/pages/TeamCreate/useTeamCreate';
import { MY_TASKS_TABS, MyTasks, type MyTasksTab } from '../src/pages/MyTasks/MyTasks';

const user = getCurrentUser();
const teams = getMyTeams();
const projects = teams.map((t) => ({ id: t.id, name: t.name, color: t.accent }));
const URL_KEYS = ['tab'] as const;
const URL_DEFAULTS = { tab: 'home' };

/** 다른 화면으로 가요. 방금 누른 요청의 읽음 표시가 DB에 저장된 뒤에 가요 */
const go = (href: string) => {
  void whenNotificationsSaved().then(() => { window.location.href = href; });
};

/** 태스크 상세로 이동 (나의 태스크에서 들어왔다고 남겨서 사이드바가 나의 태스크를 켜요) */
const openTask = (id: string, extra = '') => go(`../task/?id=${encodeURIComponent(id)}&from=my-tasks${extra}`);

/** 홈 탭 > 안 읽은 요청 줄 → 알림 종류에 맞는 화면 (알림 센터와 같은 규칙) */
const openRequest = (notificationId: string) => {
  const n = getMyRequests().find((r) => r.id === notificationId);
  const href = n && notificationHref(n, 'my-tasks');
  if (href) go(href);
};

// 공통 틀(AppLayout) + 사이드바 + 나의 태스크 (Storybook Pages/MyTasks와 같은 배치)
// 지금 탭을 주소(?tab=…)에 남겨서 새로고침·링크 공유·뒤로 가기가 되게 해요
export function App() {
  const [params, setParams] = useUrlState(URL_KEYS, URL_DEFAULTS);
  const teamCreate = useTeamCreate();
  const tab = (MY_TASKS_TABS as readonly string[]).includes(params.tab ?? '') ? (params.tab as MyTasksTab) : 'home';
  const [creating, setCreating] = useState(false);
  // 새 태스크를 만들면 화면을 다시 그려 목록에 바로 보이게 해요
  const [version, setVersion] = useState(0);

  return (
    <AppLayout
      sidebar={
        <Sidebar
          activeMenu="my-tasks"
          projects={projects}
          userName={user.name}
          avatar={<Avatar size="medium" initial={user.name[0]} src={user.avatarUrl ?? undefined} />}
          onMenuSelect={(menu) => {
            if (menu === 'home') window.location.href = '../';
            if (menu === 'team-project') window.location.href = '../team-project-all/';
            if (menu === 'notifications') window.location.href = '../notifications/';
            if (menu === 'settings') window.location.href = '../settings/';
          }}
          onProjectSelect={(id) => {
            const slug = teams.find((t) => t.id === id)?.slug;
            if (id === ALL_PROJECTS_ID) { window.location.href = '../team-project-all/'; return; }
            const query = !slug ? '' : `?team=${encodeURIComponent(slug)}`;
            window.location.href = `../team-project-home/${query}`;
          }}
          onProjectCreate={teamCreate.open}
        />
      }
    >
      <MyTasks
        key={version}
        tab={tab}
        onTabChange={(next) => setParams({ tab: next })}
        onCreateTask={() => setCreating(true)}
        onTaskSelect={(id) => openTask(id)}
        onRequestSelect={openRequest}
        onRequestSubmit={(id) => openTask(id, '&submit=1')}
        onReportProgress={(id) => openTask(id, '#report')}
      />
      {creating && (
        <TaskCreatePopup open onClose={() => setCreating(false)} onCreated={() => setVersion((v) => v + 1)} />
      )}
      {teamCreate.modal}
    </AppLayout>
  );
}
