import { useId, useState, type ReactNode } from 'react';
import { NOW, createMilestones, currentMilestoneIndex, getMyNotifications, getMyTasks, type NewMilestoneInput } from '../../mocks/queries';
import { milestoneLabel } from '../../components/MilestoneChip/MilestoneChip';
import { guessMilestoneType } from '../ProjectStart/generateMilestones';
import type { ProjectSetupResult } from '../ProjectStart/ProjectStartModal';
import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { ProjectSetupBanner } from '../ProjectStart/ProjectSetupBanner';
import { ProjectStartModal } from '../ProjectStart/ProjectStartModal';
import { useProjectSetupDraft } from '../ProjectStart/useProjectSetupDraft';
import { MoreMenu } from './MoreMenu';
import { MenuItem } from '../../components/Dropdown/Dropdown';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import { ALL_PROJECTS_ID, Sidebar, type SidebarMenu } from '../../components/Sidebar/Sidebar';
import { TabItem, Tabs } from '../../components/Tab/Tab';
import { TaskCreatePopup } from '../../components/TaskCreatePopup/TaskCreatePopup';
import type { Task } from '../../mocks/types';
import { TeamProjectAll } from '../TeamProjectAll/TeamProjectAll';
import { ProjectHistory } from './ProjectHistory';
import { STATUS_LABEL } from '../../components/StatusChip/StatusChip';
import { ProjectLibrary } from './ProjectLibrary';
import { ProjectSchedule } from './ProjectSchedule';
import { TaskBoard } from './TaskBoard';
import { demoToday, getHomeProjects, homeUser, milestoneEvent, toBoardTask, type BoardTask, type Project, type ProjectEvent, type ProjectActivity } from './projectData';
import { useTeamCreate } from '../TeamCreate/useTeamCreate';
import { TeamNotice } from '../TeamNotice/TeamNotice';
import type { Notice } from '../TeamNotice/noticeData';
import { DocumentEditorView } from '../DocumentEditor/DocumentEditorView';
import { headlineOf, initialNoticesFor, noticeMembersFor } from './projectNotices';
import { templateDoc } from './templateDocs';
import styles from './TeamProjectHome.module.css';

const defaultProjects = getHomeProjects();
const tabs = ['홈', '전체 일정', '팀 태스크 관리', '히스토리', '자료실'] as const;
export type TeamProjectTab = (typeof tabs)[number];
/** 주소(?tab=…)에 쓰는 탭 이름 */
export const TEAM_PROJECT_TAB_SLUG: Record<TeamProjectTab, string> = {
  '홈': 'home',
  '전체 일정': 'schedule',
  '팀 태스크 관리': 'tasks',
  '히스토리': 'history',
  '자료실': 'files',
};

function Templates({ project }: { project: Project }) {
  return <ul className={styles.templates}>
    {project.templates.map((file) => <li key={file.name}>
      <a href={file.url} download={file.filename}>{file.name}<Icon name="download" size={16} /></a>
    </li>)}
  </ul>;
}

/** 로컬 날짜(Date) → 'YYYY-MM-DD' (시작하기 결과의 날짜는 그날 0시예요) */
const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function ProjectSummary({ project, milestones, today, show, onFiles, notice, onOpenNotice, onSetupComplete }: {
  today: string;
  project: Project;
  /** 이 팀 마일스톤 (전체 일정 탭과 같은 데이터) */
  milestones: ProjectEvent[];
  /** 공지 바에 보여줄 한 줄 (고정 → 최신 공지) */
  notice?: string;
  /** 공지 바를 눌렀을 때: 팀 공지 화면 열기 */
  onOpenNotice: () => void;
  show: (title: string, content: ReactNode) => void;
  onFiles: () => void;
  /** 시작하기 [완료]: 마일스톤을 DB에 저장해요 */
  onSetupComplete: (result: ProjectSetupResult) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(true);
  const settingsId = useId();
  const setup = useProjectSetupDraft(project.id);
  const [open, setOpen] = useState(false);
  const days = [today, ...project.schedule.flatMap(event => [event.startAt, event.endAt ?? event.startAt]),
    ...project.tasks.flatMap(task => task.dueAt ? [task.dueAt] : [])].map(value => value.slice(0, 10)).sort();
  const team = { id: project.id, name: project.name, startDate: new Date(days[0] + 'T00:00:00'),
    endDate: new Date(days[days.length - 1] + 'T00:00:00') };
  // 단계는 시작일 순, 지금 단계는 모든 화면과 같은 기준(날짜)으로
  const steps = [...milestones].sort((a, b) => a.startAt.localeCompare(b.startAt) || (a.endAt ?? '').localeCompare(b.endAt ?? ''));
  const current = currentMilestoneIndex(steps, today);
  const groundRules = setup.result?.groundRules ?? project.rules;
  const ruleList = (list: string[]) => <ul className={styles.rules}>{list.map((rule) => <li key={rule}>{rule}</li>)}</ul>;
  // 홈 카드에는 3개까지만, 전체는 팝업(제목 줄 › 또는 'N개 더 보기')에서 봐요
  const RULE_PREVIEW = 3;
  const hiddenRules = Math.max(0, groundRules.length - RULE_PREVIEW);
  const allRules = groundRules.length ? ruleList(groundRules) : <p className={styles.emptySetting}>아직 정한 그라운드 룰이 없어요.</p>;
  const previewRules = groundRules.length ? <>
    {ruleList(groundRules.slice(0, RULE_PREVIEW))}
    {hiddenRules > 0 && <button className={styles.moreRules} onClick={() => show('그라운드 룰', allRules)}>
      {hiddenRules}개 더 보기<Icon name="chevron-right" size={16} /></button>}
  </> : allRules;
  return <>
    {setup.status !== 'done' && <ProjectSetupBanner status={setup.status} onAction={() => setOpen(true)} />}
    <ProjectStartModal open={open} onClose={() => setOpen(false)} team={team} today={new Date(today + 'T00:00:00')} onComplete={onSetupComplete} />
    <button className={styles.notice} onClick={onOpenNotice}>
      <Badge shape="pill" type="neutral-weak">공지</Badge><strong>{notice || '등록된 공지가 없어요.'}</strong><Icon name="chevron-right" />
    </button>
    <section>
      <h2><button className={styles.fold} aria-expanded={expanded} aria-controls={settingsId} onClick={() => setExpanded(!expanded)}>
        <Icon name={expanded ? 'chevron-down' : 'chevron-right'} />프로젝트 설정
      </button></h2>
      <div className={styles.settingsGrid} id={settingsId} hidden={!expanded}>
        <article>
          <button className={styles.sectionLink} onClick={() => show('그라운드 룰', allRules)}>그라운드 룰<Icon name="chevron-right" /></button>
          {previewRules}
        </article>
        <article>
          <button className={styles.sectionLink} onClick={onFiles}>팀 프로젝트 양식<Icon name="chevron-right" /></button>
          {project.templates.length ? <Templates project={project} /> : <p className={styles.emptySetting}>등록한 프로젝트 양식이 없어요.</p>}
        </article>
      </div>
    </section>
    <section className={styles.milestone} aria-label="프로젝트 마일스톤">
      <h2 className="typo-heading4">{project.description || '프로젝트 마일스톤'}</h2>
      {steps.length ? <ol>{steps.map((step, index) => <li key={step.id ?? step.title + step.startAt}
        data-complete={index < current}
        aria-current={index === current ? 'step' : undefined}>
        {step.milestoneType ? milestoneLabel({ type: step.milestoneType, name: step.title }) : step.title}</li>)}</ol> : <p className={styles.emptySetting}>등록한 마일스톤이 없어요.</p>}
    </section>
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
  /** 사이드바 '알림'을 누르면 호출. 없으면 알림 목록 팝업을 보여줘요 (Storybook) */
  onOpenNotifications?: () => void;
  /** 사이드바 '설정'을 누르면 호출. 없으면 계정 정보 팝업을 보여줘요 (Storybook) */
  onOpenSettings?: () => void;
  /** 지금 보는 프로젝트·탭. 넘기면 바깥(주소 등)이 정해요 */
  projectId?: string;
  tab?: TeamProjectTab;
  /** 프로젝트나 탭을 바꿨을 때 (프로젝트를 바꾸면 탭은 홈으로 돌아가요) */
  onNavigate?: (next: { projectId: string; tab: TeamProjectTab }) => void;
};

export function TeamProjectHome({ projects = defaultProjects, profile = homeUser, today = demoToday, initialView, onOpenMyTasks, onOpenHome, onOpenNotifications, onOpenSettings,
  projectId: projectIdProp, tab: tabProp, onNavigate }: TeamProjectHomeProps) {
  const [projectIdState, setProjectIdState] = useState(projects[0]?.id);
  const [tabState, setTabState] = useState<TeamProjectTab>('홈');
  const projectId = projectIdProp ?? projectIdState;
  const tab = tabProp ?? tabState;
  // 홈 공지 바 → 팀 공지 화면, 자료실 [사용하기] → 문서 편집기. 탭이나 프로젝트를 바꾸면 닫혀요
  const [noticeOpenFor, setNoticeOpenFor] = useState<string | null>(null);
  const [notices, setNotices] = useState<Record<string, Notice[]>>({});
  const [editor, setEditor] = useState<{ projectId: string; templateName: string } | null>(null);
  const [removedTemplates, setRemovedTemplates] = useState<Record<string, string[]>>({});
  const [changedTasks, setChangedTasks] = useState<Record<string, BoardTask[]>>({});
  const [addedEvents, setAddedEvents] = useState<Record<string, ProjectEvent[]>>({});
  const [changes, setChanges] = useState<Record<string, ProjectActivity[]>>({});
  const teamCreate = useTeamCreate();
  const [dialog, setDialog] = useState<{ title: string; content: ReactNode } | null>(null);
  const [creating, setCreating] = useState(false);
  const project = projects.find((item) => item.id === projectId) ?? projects[0];
  const tasks = project ? changedTasks[project.id] ?? project.tasks : [];
  const show = (title: string, content: ReactNode) => setDialog({ title, content });
  const projectNotices = project ? notices[project.id] ?? initialNoticesFor(project, today) : [];
  const noticeOpen = Boolean(project) && tab === '홈' && noticeOpenFor === project?.id;
  const editing = project && tab === '자료실' && editor?.projectId === project.id ? editor : null;
  function navigate(nextProjectId: string, nextTab: TeamProjectTab) {
    setNoticeOpenFor(null);
    setEditor(null);
    setProjectIdState(nextProjectId);
    setTabState(nextTab);
    onNavigate?.({ projectId: nextProjectId, tab: nextTab });
  }
  const setTab = (next: TeamProjectTab) => { if (project) navigate(project.id, next); };

  function selectProject(id: string) {
    navigate(id, '홈');
    setDialog(null);
  }

  function selectMenu(menu: SidebarMenu) {
    switch (menu) {
      case 'home': if (onOpenHome) { onOpenHome(); break; } setTab('홈'); break;
      case 'team-project': selectProject(ALL_PROJECTS_ID); break;
      case 'my-tasks': if (onOpenMyTasks) { onOpenMyTasks(); break; } show('나의 태스크', <ul>{getMyTasks().map((task) => <li key={task.id}>{task.title}</li>)}</ul>); break;
      case 'notifications': if (onOpenNotifications) { onOpenNotifications(); break; } show('알림', <ul>{getMyNotifications().map((item) => <li key={item.id}>{item.message}</li>)}</ul>); break;
      case 'settings': if (onOpenSettings) { onOpenSettings(); break; } show('계정 정보', profile.name); break;
    }
  }

  const [openedAt] = useState(Date.now);
  // 히스토리 '방금 전' 기준. 오늘이 페이지를 연 날이면 연 시각부터, 아니면(Storybook에서 날짜 지정) 그날 09:00부터 흘러가요
  const historyStart = today === NOW.slice(0, 10) ? Date.parse(NOW) : Date.parse(today + 'T09:00:00+09:00');
  const historyNow = historyStart + (Date.now() - openedAt);
  function recordActivity(ownerId: string, kind: ProjectActivity['kind'], title: string, detail?: string) {
    const activity = { id: crypto.randomUUID(), kind, title, detail, author: profile.name, time: historyNow };
    setChanges(previous => ({ ...previous, [ownerId]: [activity, ...(previous[ownerId] ?? [])] }));
  }

  function saveTask(task: BoardTask) {
    const owner = task.projectId ? projects.find(item => item.id === task.projectId) : project;
    if (!owner) return;
    const tasks = changedTasks[owner.id] ?? owner.tasks;
    const existing = tasks.find((item) => item.id === task.id);
    const next = existing ? tasks.map((item) => item.id === task.id ? task : item) : [...tasks, task];
    setChangedTasks((previous) => ({ ...previous, [owner.id]: next }));
    if (existing && existing.status !== task.status) {
      recordActivity(owner.id, '상태 변경', task.title, STATUS_LABEL[existing.status] + ' → ' + STATUS_LABEL[task.status]);
    } else {
      recordActivity(owner.id, existing ? '태스크 수정' : '태스크 추가', task.title);
    }
  }

  function deleteTask(task: BoardTask) {
    const owner = task.projectId ? projects.find(item => item.id === task.projectId) : project;
    if (!owner) return;
    setChangedTasks(previous => ({ ...previous,
      [owner.id]: (previous[owner.id] ?? owner.tasks).filter(item => item.id !== task.id),
    }));
    recordActivity(owner.id, '태스크 삭제', task.title);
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

  /** 마일스톤을 DB에 저장하고 그 팀 일정 · 홈 단계 목록 · 히스토리에 붙여요. 저장에 실패하면 에러를 던져요 */
  async function addMilestones(owner: Project, items: NewMilestoneInput[]) {
    const created = await createMilestones(owner.id, items);
    setAddedEvents(previous => ({ ...previous,
      [owner.id]: [...(previous[owner.id] ?? []), ...created.map(m => milestoneEvent(m, owner.color))] }));
    created.forEach(m => recordActivity(owner.id, '마일스톤 추가', m.name));
  }

  /** 시작하기 [완료]: AI가 만든(또는 고친) 단계를 마일스톤으로 저장 */
  function saveSetupMilestones(owner: Project, result: ProjectSetupResult) {
    return addMilestones(owner, result.milestones.map(m => ({
      type: m.type ?? guessMilestoneType(m.title),
      name: m.title.trim() || '이름 없는 단계',
      startDate: localDay(m.startDate), endDate: localDay(m.endDate),
    })));
  }

  const schedule = project ? [...project.schedule, ...(addedEvents[project.id] ?? [])] : [];

  return (
    <AppLayout className={styles.page} data-home={projectId !== ALL_PROJECTS_ID && tab === '홈'} sidebar={
      <Sidebar activeMenu="team-project" projects={projects} activeProjectId={projectId}
        userName={profile.name} avatar={<Avatar size="medium" initial={profile.name.charAt(0)} src={profile.avatarUrl ?? undefined} />}
        onMenuSelect={selectMenu} onProjectSelect={selectProject} onProjectCreate={teamCreate.open} onUserMenuClick={() => show('계정 정보', profile.name)} />
    }>
      {projectId === ALL_PROJECTS_ID ? <TeamProjectAll projects={projects} tasksByProject={changedTasks}
        today={today} initialView={initialView} onSave={saveTask} onDelete={deleteTask} onCreate={() => setCreating(true)} /> : project ? <main className={styles.main}>
        <header className={styles.header}>
          <div className={styles.titleBlock}>
          <div className={styles.heading}><h1 className="typo-heading1">{project.name}</h1>
            <MoreMenu label={project.name}>
              <MenuItem label="초대 링크 생성"
                onSelect={() => show('초대 링크 생성', '데모에서는 초대 링크를 발급할 수 없습니다.')} />
              <MenuItem label="프로젝트 설정"
                onSelect={() => show('프로젝트 설정', <><strong>{project.name}</strong><p>{project.description}</p></>)} />
            </MoreMenu>
          </div>
          {project.description && <p className={styles.subtitle}>{project.description}</p>}
          </div>
          <div className={styles.tabScroll}>
            <Tabs value={tab} onValueChange={(v) => setTab(v as TeamProjectTab)} aria-label="프로젝트 메뉴">
              {tabs.map((name) => <TabItem value={name} key={name}>{name}</TabItem>)}
            </Tabs>
          </div>
        </header>
        {noticeOpen && <TeamNotice key={'notice-' + project.id} notices={projectNotices} members={noticeMembersFor(project)}
          onNoticesChange={(next) => setNotices(previous => ({ ...previous, [project.id]: next }))}
          onBack={() => setNoticeOpenFor(null)} />}
        {tab === '홈' && !noticeOpen && <ProjectSummary key={'summary-' + project.id} project={project} today={today} show={show}
          notice={headlineOf(projectNotices) ?? project.notice} onOpenNotice={() => setNoticeOpenFor(project.id)} onFiles={() => setTab('자료실')}
          milestones={schedule.filter(event => event.kind === 'milestone')} onSetupComplete={result => saveSetupMilestones(project, result)} />}
        {((tab === '홈' && !noticeOpen) || tab === '팀 태스크 관리') && <TaskBoard key={tab + project.id} management={tab === '팀 태스크 관리'} tasks={tasks} today={today} projects={[project]} homeList={tab === '홈'}
          initialView={initialView} onSave={saveTask} onDelete={deleteTask} onCreate={() => setCreating(true)} />}
        {tab === '전체 일정' && <ProjectSchedule key={project.id} today={today}
          events={schedule} onCreateTask={() => setCreating(true)}
          onAdd={async event => {
            if (event.kind === 'milestone') {
              // 마일스톤은 DB에 저장 (다른 화면에도 보이게)
              await addMilestones(project, [{ type: event.milestoneType ?? guessMilestoneType(event.title), name: event.title,
                startDate: event.startAt, endDate: event.endAt ?? event.startAt }]);
              return;
            }
            setAddedEvents(previous => ({ ...previous, [project.id]: [...(previous[project.id] ?? []), { ...event, color: project.color }] }));
            recordActivity(project.id, '일정 추가', event.title);
          }} />}
        {tab === '히스토리' && <ProjectHistory key={project.id} projectName={project.name}
          activities={[...(changes[project.id] ?? []), ...(project.history ?? [])]} now={historyNow} />}
        {editing && <DocumentEditorView key={'editor-' + project.id + editing.templateName}
          title={templateDoc(editing.templateName).title} templateName={editing.templateName} content={templateDoc(editing.templateName).html}
          projectId={project.id} projects={projects.map(({ id, name }) => ({ id, name }))}
          onBack={() => setEditor(null)} onOpenLibrary={() => setEditor(null)} />}
        {tab === '자료실' && !editing && <ProjectLibrary key={project.id} project={project}
          onUse={name => setEditor({ projectId: project.id, templateName: name })}
          onEdit={name => setEditor({ projectId: project.id, templateName: name })}
          removed={removedTemplates[project.id] ?? []}
          onRemove={name => setRemovedTemplates(previous => ({ ...previous, [project.id]: [...(previous[project.id] ?? []), name] }))}
          onRestore={name => setRemovedTemplates(previous => ({ ...previous, [project.id]: (previous[project.id] ?? []).filter(n => n !== name) }))} />}
      </main> : <main className={styles.main}><h1>팀 프로젝트</h1><p>참여 중인 프로젝트가 없습니다.</p></main>}
      {dialog && <Popup open title={dialog.title} onClose={() => setDialog(null)}>{dialog.content}</Popup>}
      {creating && <TaskCreatePopup open defaultTeamId={projectId === ALL_PROJECTS_ID ? undefined : project?.id}
        onClose={() => setCreating(false)} onCreated={addCreatedTask} />}
      {teamCreate.modal}
    </AppLayout>
  );
}
