import { useEffect, useState } from 'react';
import { supabase } from '../src/lib/supabase';
import { isLoadedFromSupabase } from '../src/mocks/loadFromSupabase';
import { ALL_PROJECTS_ID } from '../src/components/Sidebar/Sidebar';
import { useUrlState } from '../src/lib/useUrlState';
import { getMyTeams } from '../src/mocks/queries';
import { getHomeProjects } from '../src/pages/TeamProjectHome/projectData';
import { PROJECT_SETTINGS_TABS, type ProjectSettingsTab } from '../src/pages/TeamProjectHome/ProjectSettingsPopup';
import { TEAM_PROJECT_TAB_SLUG, TeamProjectHome, type TeamProjectTab } from '../src/pages/TeamProjectHome/TeamProjectHome';

const initialProjects = getHomeProjects();
// 주소에는 팀 id(uuid) 대신 짧은 slug를 써요 (?team=capstone)
const slugById = new Map(getMyTeams().map((t) => [t.id, t.slug]));
const idBySlug = new Map(getMyTeams().map((t) => [t.slug, t.id]));
const TAB_BY_SLUG = Object.fromEntries(
  Object.entries(TEAM_PROJECT_TAB_SLUG).map(([tab, slug]) => [slug, tab as TeamProjectTab]),
);
// settings: 프로젝트 설정 팝업이 열린 탭 (?settings=members). 뒤로 가기로 팝업이 다시 열려요
const URL_KEYS = ['team', 'tab', 'settings'] as const;
// 첫 번째 팀 · 홈 탭은 주소에서 빼요 (/team-project-home/ 만 있으면 그 화면)
const URL_DEFAULTS = { team: slugById.get(initialProjects[0]?.id), tab: TEAM_PROJECT_TAB_SLUG['홈'] };

// 지금 보는 팀·탭·설정 팝업을 주소(?team=…&tab=…&settings=…)에 남겨서 새로고침·링크 공유·뒤로 가기가 되게 해요.
// 설정 > 참여 프로젝트 ⋯ > 설정으로 들어오면 ?settings=open → 팀 관리 탭으로 열어요
const settingsTabOf = (value: string | undefined): ProjectSettingsTab | null =>
  value === 'open' ? 'team' : (PROJECT_SETTINGS_TABS as readonly string[]).includes(value ?? '') ? (value as ProjectSettingsTab) : null;

export function App() {
  const [projects, setProjects] = useState(initialProjects);
  // 팀 생성 [프로젝트 시작하기]로 들어오면 (?start=1) 시작하기 모달을 처음부터 열고, 주소에서는 바로 지워요
  // (새로고침 · 뒤로 가기로 다시 열리지 않게)
  const [startOnLoad] = useState(() => new URLSearchParams(window.location.search).get('start') === '1');
  useEffect(() => {
    if (!startOnLoad) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('start');
    window.history.replaceState(window.history.state, '', url);
  }, [startOnLoad]);
  useEffect(() => {
    if (!isLoadedFromSupabase() || projects.length === 0) return;
    const controller = new AbortController();
    let checking = false;
    async function refreshTeams() {
      if (document.hidden || checking) return;
      checking = true;
      try {
        const visible = new Set<string>();
        for (let i = 0; i < projects.length; i += 100) {
          const ids = projects.slice(i, i + 100).map(p => p.id);
          const { data, error } = await supabase.from('teams').select('id').in('id', ids).abortSignal(controller.signal);
          if (error || !data || controller.signal.aborted) return;
          for (const team of data) visible.add(team.id);
        }
        if (visible.size < projects.length) setProjects(projects.filter(p => visible.has(p.id)));
      } finally {
        checking = false;
      }
    }
    const interval = window.setInterval(refreshTeams, 10000);
    document.addEventListener('visibilitychange', refreshTeams);
    window.addEventListener('focus', refreshTeams);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshTeams);
      window.removeEventListener('focus', refreshTeams);
    };
  }, [projects]);
  const [params, setParams] = useUrlState(URL_KEYS, URL_DEFAULTS);
  const allProjects = /\/team-project-all(?:\/|$)/.test(window.location.pathname);
  const requestedId = params.team ? idBySlug.get(params.team) : initialProjects[0]?.id;
  const missingTeam = !allProjects && !projects.some(p => p.id === requestedId);
  const projectId = allProjects || missingTeam ? ALL_PROJECTS_ID : requestedId;
  useEffect(() => {
    if (missingTeam) setParams({ team: undefined, tab: undefined, settings: undefined }, '../team-project-all/', { replace: true });
  }, [missingTeam, setParams]);
  const tab = (params.tab && TAB_BY_SLUG[params.tab]) || '홈';

  return (
    <TeamProjectHome
      projects={projects}
      projectId={projectId}
      tab={tab}
      // 다른 화면으로 가면 설정 팝업은 닫아요 (새 기록이라 뒤로 가기로 팝업이 다시 열려요)
      onNavigate={(next) => setParams({ team: slugById.get(next.projectId), tab: TEAM_PROJECT_TAB_SLUG[next.tab], settings: undefined },
        next.projectId === ALL_PROJECTS_ID ? '../team-project-all/' : '../team-project-home/')}
      onOpenHome={() => window.location.assign('../')}
      onOpenMyTasks={() => window.location.assign('../my-tasks/')}
      onOpenNotifications={() => window.location.assign('../notifications/')}
      onOpenSettings={() => window.location.assign('../settings/')}
      settings={settingsTabOf(params.settings)}
      onSettingsChange={(next, options) => setParams({ settings: next ?? undefined }, undefined, options)}
      initialStartOpen={startOnLoad}
    />
  );
}
