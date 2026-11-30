import { AppLayout } from '../src/components/AppLayout/AppLayout';
import { Avatar } from '../src/components/Avatar/Avatar';
import { ALL_PROJECTS_ID, Sidebar } from '../src/components/Sidebar/Sidebar';
import { useUrlState } from '../src/lib/useUrlState';
import { getCurrentUser, getMyTeams } from '../src/mocks/queries';
import { forgetProfile } from '../src/pages/ProfileSelect/chooseProfile';
import { Settings } from '../src/pages/Settings/Settings';
import { SETTINGS_TABS, type SettingsTab } from '../src/pages/Settings/settingsData';
import { useTeamCreate } from '../src/pages/TeamCreate/useTeamCreate';

const user = getCurrentUser();
const teams = getMyTeams();
const projects = teams.map((t) => ({ id: t.id, name: t.name, color: t.accent }));
const URL_KEYS = ['tab'] as const;
const URL_DEFAULTS = { tab: 'profile' };

const openTeam = (id: string) => {
  if (id === ALL_PROJECTS_ID) { window.location.href = '../team-project-all/'; return; }
  const slug = teams.find((t) => t.id === id)?.slug;
  window.location.href = `../team-project-home/${slug ? `?team=${encodeURIComponent(slug)}` : ''}`;
};

// 공통 틀(AppLayout) + 사이드바 + 설정 (Storybook Pages/Settings와 같은 배치)
// 지금 탭을 주소(?tab=…)에 남겨서 새로고침·링크 공유·뒤로 가기가 되게 해요
export function App() {
  const [params, setParams] = useUrlState(URL_KEYS, URL_DEFAULTS);
  const teamCreate = useTeamCreate();
  const tab = (SETTINGS_TABS as readonly string[]).includes(params.tab ?? '') ? (params.tab as SettingsTab) : 'profile';

  return (
    <AppLayout
      sidebar={
        <Sidebar
          activeMenu="settings"
          projects={projects}
          userName={user.name}
          avatar={<Avatar size="medium" initial={user.name[0]} src={user.avatarUrl ?? undefined} />}
          onMenuSelect={(menu) => {
            if (menu === 'home') window.location.href = '../';
            if (menu === 'my-tasks') window.location.href = '../my-tasks/';
            if (menu === 'team-project') window.location.href = '../team-project-all/';
            if (menu === 'notifications') window.location.href = '../notifications/';
          }}
          onProjectSelect={openTeam}
          onProjectCreate={teamCreate.open}
        />
      }
    >
      <Settings
        tab={tab}
        onTabChange={(next) => setParams({ tab: next })}
        onOpenProject={openTeam}
        onOpenProjectSettings={(id) => {
          const slug = teams.find((t) => t.id === id)?.slug;
          window.location.href = `../team-project-home/?${slug ? `team=${encodeURIComponent(slug)}&` : ''}settings=open`;
        }}
        onCreateProject={teamCreate.open}
        // 시연용: 고른 사람을 잊고 첫 화면으로 → 누구로 들어갈지 다시 골라요
        onLogout={() => {
          forgetProfile();
          window.location.href = '../';
        }}
      />
      {teamCreate.modal}
    </AppLayout>
  );
}
