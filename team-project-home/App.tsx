import { ALL_PROJECTS_ID } from '../src/components/Sidebar/Sidebar';
import { useUrlState } from '../src/lib/useUrlState';
import { getMyTeams } from '../src/mocks/queries';
import { getHomeProjects } from '../src/pages/TeamProjectHome/projectData';
import { TEAM_PROJECT_TAB_SLUG, TeamProjectHome, type TeamProjectTab } from '../src/pages/TeamProjectHome/TeamProjectHome';

const projects = getHomeProjects();
// 주소에는 팀 id(uuid) 대신 짧은 slug를 써요 (?team=capstone)
const slugById = new Map(getMyTeams().map((t) => [t.id, t.slug]));
const idBySlug = new Map(getMyTeams().map((t) => [t.slug, t.id]));
const TAB_BY_SLUG = Object.fromEntries(
  Object.entries(TEAM_PROJECT_TAB_SLUG).map(([tab, slug]) => [slug, tab as TeamProjectTab]),
);
const URL_KEYS = ['team', 'tab'] as const;
// 첫 번째 팀 · 홈 탭은 주소에서 빼요 (/team-project-home/ 만 있으면 그 화면)
const URL_DEFAULTS = { team: slugById.get(projects[0]?.id), tab: TEAM_PROJECT_TAB_SLUG['홈'] };

// 지금 보는 팀·탭을 주소(?team=…&tab=…)에 남겨서 새로고침·링크 공유·뒤로 가기가 되게 해요
// 설정 > 참여 프로젝트 ⋯ > 설정으로 들어오면 (?settings=open) 프로젝트 설정 팝업을 열어 둬요.
// 새로고침해도 다시 열리지 않게 주소에서는 바로 지워요
function readSettingsOnLoad() {
  const query = new URLSearchParams(window.location.search);
  if (query.get('settings') !== 'open') return false;
  query.delete('settings');
  const rest = query.toString();
  window.history.replaceState(window.history.state, '', window.location.pathname + (rest ? '?' + rest : ''));
  return true;
}
const settingsOnLoad = readSettingsOnLoad();

export function App() {
  const [params, setParams] = useUrlState(URL_KEYS, URL_DEFAULTS);
  const allProjects = /\/team-project-all(?:\/|$)/.test(window.location.pathname);
  const projectId = allProjects ? ALL_PROJECTS_ID : (params.team && idBySlug.get(params.team)) || projects[0]?.id;
  const tab = (params.tab && TAB_BY_SLUG[params.tab]) || '홈';

  return (
    <TeamProjectHome
      projects={projects}
      projectId={projectId}
      tab={tab}
      onNavigate={(next) => setParams({ team: slugById.get(next.projectId), tab: TEAM_PROJECT_TAB_SLUG[next.tab] },
        next.projectId === ALL_PROJECTS_ID ? '../team-project-all/' : '../team-project-home/')}
      onOpenHome={() => window.location.assign('../')}
      onOpenMyTasks={() => window.location.assign('../my-tasks/')}
      onOpenNotifications={() => window.location.assign('../notifications/')}
      onOpenSettings={() => window.location.assign('../settings/')}
      initialSettingsOpen={settingsOnLoad}
    />
  );
}
