import { useEffect } from 'react';
import { AppLayout } from '../src/components/AppLayout/AppLayout';
import { Avatar } from '../src/components/Avatar/Avatar';
import { ALL_PROJECTS_ID, Sidebar } from '../src/components/Sidebar/Sidebar';
import { getCurrentUser, getMyTeams, NOW } from '../src/mocks/queries';
import { getTaskDetail } from '../src/mocks/taskDetailQueries';
import { TaskDetail } from '../src/pages/TaskDetail/TaskDetail';
import { useTeamCreate } from '../src/pages/TeamCreate/useTeamCreate';

const user = getCurrentUser();
const teams = getMyTeams();
const projects = teams.map((t) => ({ id: t.id, name: t.name }));

// 주소: /task/?id=<태스크 id>&from=my-tasks|team
//   from=team이면 사이드바에서 그 팀 프로젝트를, 아니면 나의 태스크를 켜요 (들어온 곳 따라)
//   submit=1이면 결과물 제출 팝업을 열고, #report면 진행 상황 보고로 내려가요 (나의 태스크 요청 탭에서 들어올 때)
const params = new URLSearchParams(window.location.search);
const taskId = params.get('id') ?? '';
const fromTeam = params.get('from') === 'team';
const fromNotifications = params.get('from') === 'notifications';
const openSubmit = params.get('submit') === '1';
const teamId = getTaskDetail(taskId)?.task.teamId;

const teamHome = (id: string) => {
  if (id === ALL_PROJECTS_ID) return '../team-project-all/';
  const slug = teams.find((t) => t.id === id)?.slug;
  return `../team-project-home/${slug ? `?team=${encodeURIComponent(slug)}` : ''}`;
};

// 공통 틀(AppLayout) + 사이드바 + 태스크 상세 (Storybook Pages/TaskDetail과 같은 배치)
export function App() {
  const teamCreate = useTeamCreate();

  useEffect(() => {
    // 새로고침해도 제출 팝업이 다시 뜨지 않게 주소에서 submit을 지워요
    if (openSubmit) {
      params.delete('submit');
      window.history.replaceState(null, '', `?${params.toString()}${window.location.hash}`);
    }
    // #report(진행 상황 보고) · #comments(댓글)로 들어오면 그 칸으로 내려가요
    const section = window.location.hash.slice(1);
    if (section === 'report' || section === 'comments') document.getElementById(section)?.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <AppLayout
      sidebar={
        <Sidebar
          activeMenu={fromTeam ? 'team-project' : fromNotifications ? 'notifications' : 'my-tasks'}
          projects={projects}
          activeProjectId={fromTeam ? teamId : undefined}
          userName={user.name}
          avatar={<Avatar size="medium" initial={user.name[0]} src={user.avatarUrl ?? undefined} />}
          onMenuSelect={(menu) => {
            if (menu === 'home') window.location.href = '../';
            if (menu === 'my-tasks') window.location.href = '../my-tasks/';
            if (menu === 'team-project') window.location.href = '../team-project-all/';
            if (menu === 'notifications') window.location.href = '../notifications/';
            if (menu === 'settings') window.location.href = '../settings/';
          }}
          onProjectSelect={(id) => {
            window.location.href = teamHome(id);
          }}
          onProjectCreate={teamCreate.open}
        />
      }
    >
      <TaskDetail
        taskId={taskId}
        now={NOW}
        openSubmit={openSubmit}
        teamHref={teamHome}
        onDeleted={() => {
          window.location.href = fromTeam && teamId ? teamHome(teamId) : '../my-tasks/?tab=manage';
        }}
        onNotFound={() => {
          window.location.href = '../my-tasks/';
        }}
      />
      {teamCreate.modal}
    </AppLayout>
  );
}
