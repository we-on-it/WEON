import { useId, useState, type ReactNode } from 'react';
import { getMyNotifications, getMyTasks } from '../../mocks/queries';
import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuItem } from '../../components/Dropdown/Dropdown';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import { ALL_PROJECTS_ID, Sidebar, type SidebarMenu } from '../../components/Sidebar/Sidebar';
import { TabItem, Tabs } from '../../components/Tab/Tab';
import { TaskCreatePopup } from '../../components/TaskCreatePopup/TaskCreatePopup';
import type { Task } from '../../mocks/types';
import { ProjectHistory } from './ProjectHistory';
import { STATUS_LABEL } from '../../components/StatusChip/StatusChip';
import { ProjectSchedule } from './ProjectSchedule';
import { TaskBoard } from './TaskBoard';
import { demoToday, getHomeProjects, homeUser, toBoardTask, type BoardTask, type Project, type ProjectEvent, type ProjectActivity } from './projectData';
import styles from './TeamProjectHome.module.css';

const defaultProjects = getHomeProjects();
const tabs = ['홈', '전체 일정', '팀 태스크 관리', '히스토리', '첨부파일'] as const;
export type TeamProjectTab = (typeof tabs)[number];
/** 주소(?tab=…)에 쓰는 탭 이름 */
export const TEAM_PROJECT_TAB_SLUG: Record<TeamProjectTab, string> = {
  '홈': 'home',
  '전체 일정': 'schedule',
  '팀 태스크 관리': 'tasks',
  '히스토리': 'history',
  '첨부파일': 'files',
};

function Templates({ project }: { project: Project }) {
  return <ul className={styles.templates}>
    {project.templates.map((file) => <li key={file.name}>
      <a href={file.url} download={file.filename}>{file.name}<Icon name="download" size={16} /></a>
    </li>)}
  </ul>;
}

function ProjectSummary({ project, show, onFiles }: {
  project: Project;
  show: (title: string, content: ReactNode) => void;
  onFiles: () => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const settingsId = useId();
  const rules = <ul className={styles.rules}>{project.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>;
  return <>
    {project.notice && <button className={styles.notice} onClick={() => show('팀 공지', project.notice)}>
      <Badge shape="pill" type="neutral-weak">공지</Badge><strong>{project.notice}</strong><Icon name="chevron-right" />
    </button>}
    {(project.rules.length > 0 || project.templates.length > 0) && <section>
      <h2><button className={styles.fold} aria-expanded={expanded} aria-controls={settingsId} onClick={() => setExpanded(!expanded)}>
        <Icon name={expanded ? 'chevron-down' : 'chevron-right'} />프로젝트 설정
      </button></h2>
      <div className={styles.settingsGrid} id={settingsId} hidden={!expanded}>
        <article>
          <button className={styles.sectionLink} onClick={() => show('그라운드 룰', rules)}>그라운드 룰<Icon name="chevron-right" /></button>
          {rules}
        </article>
        <article>
          <button className={styles.sectionLink} onClick={onFiles}>팀 프로젝트 양식<Icon name="chevron-right" /></button>
          <Templates project={project} />
        </article>
      </div>
    </section>}
    {project.milestone && <section className={styles.milestone} aria-label="프로젝트 마일스톤">
      <h2 className="typo-heading4">{project.milestone.title}</h2>
      <ol>{project.milestone.steps.map((step, index) => <li key={step}
        data-complete={index < project.milestone!.current}
        aria-current={index === project.milestone!.current ? 'step' : undefined}>{step}</li>)}</ol>
    </section>}
  </>;
}

export type TeamProjectHomeProps = {
  projects?: Project[];
  profile?: { name: string; avatarUrl?: string | null };
  today?: string;
  initialView?: 'board' | 'list';
  /** 사이드바 '나의 태스크'를 눌렀을 때 화면 이동. 없으면 태스크 목록 팝업을 보여줘요 (Storybook) */
  onOpenMyTasks?: () => void;
  /** 사이드바 '홈'을 누르면 호출. 없으면 이 화면의 홈 탭으로 바꿔요 */
  onOpenHome?: () => void;
  /** 지금 보는 프로젝트·탭. 넘기면 바깥(주소 등)이 정해요 */
  projectId?: string;
  tab?: TeamProjectTab;
  /** 프로젝트나 탭을 바꿨을 때 (프로젝트를 바꾸면 탭은 홈으로 돌아가요) */
  onNavigate?: (next: { projectId: string; tab: TeamProjectTab }) => void;
};

export function TeamProjectHome({ projects = defaultProjects, profile = homeUser, today = demoToday, initialView, onOpenMyTasks, onOpenHome,
  projectId: projectIdProp, tab: tabProp, onNavigate }: TeamProjectHomeProps) {
  const [projectIdState, setProjectIdState] = useState(projects[0]?.id);
  const [tabState, setTabState] = useState<TeamProjectTab>('홈');
  const projectId = projectIdProp ?? projectIdState;
  const tab = tabProp ?? tabState;
  const [changedTasks, setChangedTasks] = useState<Record<string, BoardTask[]>>({});
  const [addedEvents, setAddedEvents] = useState<Record<string, ProjectEvent[]>>({});
  const [changes, setChanges] = useState<Record<string, ProjectActivity[]>>({});
  const [dialog, setDialog] = useState<{ title: string; content: ReactNode } | null>(null);
  const [creating, setCreating] = useState(false);
  const project = projects.find((item) => item.id === projectId) ?? projects[0];
  const tasks = project ? changedTasks[project.id] ?? project.tasks : [];
  const show = (title: string, content: ReactNode) => setDialog({ title, content });
  function navigate(nextProjectId: string, nextTab: TeamProjectTab) {
    setProjectIdState(nextProjectId);
    setTabState(nextTab);
    onNavigate?.({ projectId: nextProjectId, tab: nextTab });
  }
  const setTab = (next: TeamProjectTab) => { if (project) navigate(project.id, next); };

  function selectProject(id: string) {
    if (id === ALL_PROJECTS_ID) {
      show('팀 프로젝트', <div className={styles.projectPicker}>{projects.map((item) =>
        <Button key={item.id} variant="neutral-weak" onClick={() => selectProject(item.id)}>{item.name}</Button>
      )}</div>);
      return;
    }
    navigate(id, '홈');
    setDialog(null);
  }

  function selectMenu(menu: SidebarMenu) {
    switch (menu) {
      case 'home': if (onOpenHome) { onOpenHome(); break; } setTab('홈'); break;
      case 'team-project': selectProject(ALL_PROJECTS_ID); break;
      case 'my-tasks': if (onOpenMyTasks) { onOpenMyTasks(); break; } show('나의 태스크', <ul>{getMyTasks().map((task) => <li key={task.id}>{task.title}</li>)}</ul>); break;
      case 'notifications': show('알림', <ul>{getMyNotifications().map((item) => <li key={item.id}>{item.message}</li>)}</ul>); break;
      case 'settings': show('계정 정보', profile.name); break;
    }
  }

  const [openedAt] = useState(Date.now);
  const historyNow = Date.parse(today + 'T09:00:00+09:00') + (Date.now() - openedAt);
  function recordActivity(kind: ProjectActivity['kind'], title: string, detail?: string) {
    if (!project) return;
    const activity = { id: crypto.randomUUID(), kind, title, detail, author: profile.name, time: historyNow };
    setChanges(previous => ({ ...previous, [project.id]: [activity, ...(previous[project.id] ?? [])] }));
  }

  function saveTask(task: BoardTask) {
    if (!project) return;
    const existing = tasks.find((item) => item.id === task.id);
    const next = existing ? tasks.map((item) => item.id === task.id ? task : item) : [...tasks, task];
    setChangedTasks((previous) => ({ ...previous, [project.id]: next }));
    if (existing && existing.status !== task.status) {
      recordActivity('상태 변경', task.title, STATUS_LABEL[existing.status] + ' → ' + STATUS_LABEL[task.status]);
    } else {
      recordActivity(existing ? '태스크 수정' : '태스크 추가', task.title);
    }
  }

  /** 새 태스크 팝업에서 만든 태스크를 그 팀 보드에 붙여요 (다른 팀을 골랐으면 그 팀 보드에) */
  function addCreatedTask(task: Task) {
    const team = projects.find((item) => item.id === task.teamId);
    if (!team) return;
    const card = toBoardTask(task);
    setChangedTasks((previous) => ({ ...previous, [team.id]: [...(previous[team.id] ?? team.tasks), card] }));
    const activity: ProjectActivity = { id: crypto.randomUUID(), kind: '태스크 추가', title: task.title, author: profile.name, time: historyNow };
    setChanges((previous) => ({ ...previous, [team.id]: [activity, ...(previous[team.id] ?? [])] }));
  }

  return (
    <AppLayout className={styles.page} data-home={tab === '홈'} sidebar={
      <Sidebar activeMenu="team-project" projects={projects} activeProjectId={project?.id}
        userName={profile.name} avatar={<Avatar initial={profile.name.charAt(0)} src={profile.avatarUrl ?? undefined} />}
        onMenuSelect={selectMenu} onProjectSelect={selectProject} onUserMenuClick={() => show('계정 정보', profile.name)} />
    }>
      {project ? <main className={styles.main}>
        <header className={styles.header}>
          <div className={styles.heading}><h1 className="typo-heading1">{project.name}</h1>
            <DropdownMenu width={180} sideOffset={12} className={styles.projectMenu} trigger={
              <button type="button" className={styles.iconButton} aria-label={project.name + ' 더보기'}><Icon name="more" /></button>
            }>
              <MenuItem label="초대 링크 생성" leading={<Icon name="link" size={16} />}
                onSelect={() => show('초대 링크 생성', '데모에서는 초대 링크를 발급할 수 없습니다.')} />
              <div role="separator" className={styles.menuDivider} />
              <MenuItem label="프로젝트 설정" leading={<Icon name="settings" size={16} fill />}
                onSelect={() => show('프로젝트 설정', <><strong>{project.name}</strong><p>{project.description}</p></>)} />
            </DropdownMenu>
          </div>
          <div className={styles.tabScroll}>
            <Tabs value={tab} onValueChange={(v) => setTab(v as TeamProjectTab)} aria-label="프로젝트 메뉴" className={styles.tabs}>
              {tabs.map((name) => <TabItem value={name} key={name} className={styles.tab}>{name}</TabItem>)}
            </Tabs>
          </div>
        </header>
        {tab === '홈' && <ProjectSummary key={'summary-' + project.id} project={project} show={show} onFiles={() => setTab('첨부파일')} />}
        {(tab === '홈' || tab === '팀 태스크 관리') && <TaskBoard key={'tasks-' + project.id} tasks={tasks} today={today} project={project}
          initialView={initialView} onSave={saveTask} onCreate={() => setCreating(true)} />}
        {tab === '전체 일정' && <ProjectSchedule key={project.id} today={today}
          events={[...project.schedule, ...(addedEvents[project.id] ?? [])]} onCreateTask={() => setCreating(true)}
          onAdd={event => {
            setAddedEvents(previous => ({ ...previous, [project.id]: [...(previous[project.id] ?? []), event] }));
            recordActivity(event.kind === 'milestone' ? '마일스톤 추가' : '일정 추가', event.title);
          }} />}
        {tab === '히스토리' && <ProjectHistory key={project.id} projectName={project.name}
          activities={[...(changes[project.id] ?? []), ...(project.history ?? [])]} now={historyNow} />}
        {tab === '첨부파일' && <section className={styles.panel}><h2>팀 프로젝트 양식</h2>
          {project.templates.length ? <Templates project={project} /> : <p>등록된 양식이 없습니다.</p>}
        </section>}
      </main> : <main className={styles.main}><h1>팀 프로젝트</h1><p>참여 중인 프로젝트가 없습니다.</p></main>}
      {dialog && <Popup open title={dialog.title} onClose={() => setDialog(null)}>{dialog.content}</Popup>}
      {creating && <TaskCreatePopup open defaultTeamId={project?.id} onClose={() => setCreating(false)} onCreated={addCreatedTask} />}
    </AppLayout>
  );
}
