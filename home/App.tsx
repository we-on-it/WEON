import { getMyTeams } from '../src/mocks/queries';
import { ALL_PROJECTS_ID, type SidebarMenu } from '../src/components/Sidebar/Sidebar';
import { Home } from '../src/pages/Home/Home';

/** 사이드바 메뉴 → 이동할 화면 (아직 없는 화면은 그대로 머물러요). 홈은 사이트 첫 화면(/)이라 경로가 ./ 로 시작해요 */
const MENU_PAGES: Partial<Record<SidebarMenu, string>> = {
  'my-tasks': './my-tasks/',
  'team-project': './team-project-all/',
  notifications: './notifications/',
  settings: './settings/',
};

export function App() {
  return (
    <Home
      onProjectSelect={id => {
        const slug = getMyTeams().find(team => team.id === id)?.slug;
        if (id === ALL_PROJECTS_ID) window.location.assign('./team-project-all/');
        else if (slug) window.location.assign('./team-project-home/?team=' + encodeURIComponent(slug));
      }}
      onMenuSelect={(menu) => {
        const page = MENU_PAGES[menu];
        if (page) window.location.assign(page);
      }}
      onOpenRequests={() => window.location.assign('./my-tasks/?tab=requests')}
      onOpenTodos={() => window.location.assign('./my-tasks/')}
      onOpenTasks={() => window.location.assign('./team-project-home/')}
    />
  );
}
