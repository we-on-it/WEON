import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { NOW, createEvent, createMilestones, currentMilestoneIndex, deleteEvent, deleteMilestone, forgetTeam, getCurrentUser, getMilestoneTasks, getMyNotifications, getMyTasks, getTeamMembers, getUser, moveEvent, updateEvent, updateMilestoneDates, type EventInput, type NewMilestoneInput } from '../../mocks/queries';
import { guessMilestoneType } from '../ProjectStart/generateMilestones';
import { editedEvent, movedEvent } from './scheduleEdit';
import type { ProjectSetupResult } from '../ProjectStart/ProjectStartModal';
import { AppLayout } from '../../components/AppLayout/AppLayout';
import { Avatar } from '../../components/Avatar/Avatar';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { ProjectSetupBanner } from '../ProjectStart/ProjectSetupBanner';
import { ProjectStartModal } from '../ProjectStart/ProjectStartModal';
import { useProjectSetupDraft } from '../ProjectStart/useProjectSetupDraft';
import { GroundRulesPopup } from './GroundRulesPopup';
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
import { deleteTask as deleteTaskInDb } from '../../mocks/taskDetailQueries';
import { isLoadedFromSupabase, teamIntro } from '../../mocks/loadFromSupabase';
import { deleteTeamInDb, saveTeamInfoInDb } from '../TeamCreate/teamApi';
import { useTeamCreate } from '../TeamCreate/useTeamCreate';
import { TeamNotice } from '../TeamNotice/TeamNotice';
import type { Notice } from '../TeamNotice/noticeData';
import { DocumentEditorView } from '../DocumentEditor/DocumentEditorView';
import { headlineOf, initialNoticesFor, noticeMembersFor } from './projectNotices';
import { templateDoc } from './templateDocs';
import { ProjectSettingsPopup, type ProjectSettingsTab, type SettingsMember } from './ProjectSettingsPopup';
import { ToastBar } from '../../components/ToastBar/ToastBar';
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

function ProjectSummary({ project, milestones, today, show, onFiles, notice, onOpenNotice, onSetupComplete, rulesOverride, onDeleteRules, initialStartOpen = false }: {
  today: string;
  /** 처음부터 시작하기 모달을 열어 둘지 (팀 생성 [프로젝트 시작하기]로 들어왔을 때) */
  initialStartOpen?: boolean;
  project: Project;
  /** 프로젝트 설정 > 그라운드 룰 변경에서 저장한 룰. 있으면 시작하기 결과보다 먼저 써요 */
  rulesOverride?: string[];
  onDeleteRules?: (selected: number[]) => boolean;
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
  const [open, setOpen] = useState(initialStartOpen);
  // 프로젝트 기간: 팀을 만들 때 정한 기간을 쓰고, 기간이 없는 예전 팀만 오늘 · 일정 · 태스크 마감으로 짐작해요
  // (새 팀은 일정이 없어서 짐작하면 시작일 = 마감일 = 오늘이 되고, 마일스톤 날짜가 전부 같아져요)
  const days = [today, ...project.schedule.flatMap(event => [event.startAt, event.endAt ?? event.startAt]),
    ...project.tasks.flatMap(task => task.dueAt ? [task.dueAt] : [])].map(value => value.slice(0, 10)).sort();
  const team = { id: project.id, name: project.name,
    startDate: new Date((project.startDate ?? days[0]) + 'T00:00:00'),
    endDate: new Date((project.endDate ?? days[days.length - 1]) + 'T00:00:00') };
  // 단계는 시작일 순, 지금 단계는 모든 화면과 같은 기준(날짜)으로
  const steps = [...milestones].sort((a, b) => a.startAt.localeCompare(b.startAt) || (a.endAt ?? '').localeCompare(b.endAt ?? ''));
  const current = currentMilestoneIndex(steps, today);
  const groundRules = rulesOverride ?? setup.result?.groundRules ?? project.rules;
  const [rulesOpen, setRulesOpen] = useState(false);
  const ruleList = (list: string[]) => <ul className={styles.rules}>{list.map((rule) => <li key={rule}>{rule}</li>)}</ul>;
  // 홈 카드에는 3개까지만, 전체는 팝업(제목 줄 › 또는 'N개 더 보기')에서 봐요
  const RULE_PREVIEW = 3;
  const hiddenRules = Math.max(0, groundRules.length - RULE_PREVIEW);
  const allRules = groundRules.length ? ruleList(groundRules) : <p className={styles.emptySetting}>아직 정한 그라운드 룰이 없어요.</p>;
  const previewRules = groundRules.length ? <>
    {ruleList(groundRules.slice(0, RULE_PREVIEW))}
    {hiddenRules > 0 && <button className={styles.moreRules} onClick={() => setRulesOpen(true)}>
      {hiddenRules}개 더 보기<Icon name="chevron-right" size={16} /></button>}
  </> : allRules;
  return <>
    {setup.status !== 'done' && !project.tasks.length && !milestones.length && <ProjectSetupBanner className={styles.setupBanner} status={setup.status} onAction={() => setOpen(true)} />}
    <ProjectStartModal open={open} onClose={() => setOpen(false)} team={team} today={new Date(today + 'T00:00:00')} onComplete={onSetupComplete} />
    <button className={styles.notice} onClick={onOpenNotice}>
      <Badge shape="pill" type="brand-weak">공지</Badge><strong>{notice || '등록된 공지가 없어요.'}</strong><Icon name="chevron-right" />
    </button>
    <section>
      <h2><button className={styles.fold} aria-expanded={expanded} aria-controls={settingsId} onClick={() => setExpanded(!expanded)}>
        <Icon name={expanded ? 'chevron-down' : 'chevron-right'} />프로젝트 설정
      </button></h2>
      <div className={styles.settingsGrid} id={settingsId} hidden={!expanded}>
        <article>
          <button className={styles.sectionLink} aria-label="그라운드 룰 전체 보기" aria-haspopup="dialog" onClick={() => setRulesOpen(true)}>그라운드 룰<Icon name="chevron-right" /></button>
          {previewRules}
          {rulesOpen && <GroundRulesPopup key={JSON.stringify(groundRules)} rules={groundRules}
            onClose={() => setRulesOpen(false)} onDelete={onDeleteRules} />}
        </article>
        <article>
          <button className={styles.sectionLink} onClick={onFiles}>팀 프로젝트 양식<Icon name="chevron-right" /></button>
          {project.templates.length ? <Templates project={project} /> : <p className={styles.emptySetting}>등록한 프로젝트 양식이 없어요.</p>}
        </article>
      </div>
    </section>
    <section className={styles.milestone} aria-label="마일스톤">
      <h2 className="typo-heading4">마일스톤</h2>
      {steps.length ? <ol>{steps.map((step, index) => <li key={step.id ?? step.title + step.startAt}
        data-complete={index < current}
        aria-current={index === current ? 'step' : undefined}>
        {step.title}</li>)}</ol> : <p className={styles.emptySetting}>등록한 마일스톤이 없어요.</p>}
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
  /** 처음부터 프로젝트 설정 팝업을 열어 둘지 (설정 > 참여 프로젝트 ⋯ > 설정에서 들어올 때) */
  initialSettingsOpen?: boolean;
  /**
   * 넘기면 프로젝트 설정 팝업을 주소로 관리해요 (null = 닫힘, 탭 이름 = 그 탭으로 열림).
   * 뒤로 가기로 팝업이 다시 열려요 (팀원 관리 > 태스크 보기 → 뒤로 가기). 없으면 화면 안에서만 열고 닫아요 (스토리)
   */
  settings?: ProjectSettingsTab | null;
  /** 팝업을 열고 닫거나 탭을 바꿀 때. replace = 방문 기록을 쌓지 않음 (탭 바꾸기 · 닫기) */
  onSettingsChange?: (tab: ProjectSettingsTab | null, options?: { replace?: boolean }) => void;
  /** 처음 보는 프로젝트의 시작하기 모달을 처음부터 열어 둘지 (팀 생성 [프로젝트 시작하기] → ?start=1) */
  initialStartOpen?: boolean;
};

/** 프로젝트 설정에서 바꾼 것. DB 연결 전이라 이 화면 안에서만 유지돼요 */
type ProjectOverride = { name?: string; course?: string; about?: string; rules?: string[]; leaderId?: string; removed?: string[] };

export function TeamProjectHome({ projects: projectsProp = defaultProjects, profile = homeUser, today = demoToday, initialView, onOpenMyTasks, onOpenHome, onOpenNotifications, onOpenSettings,
  projectId: projectIdProp, tab: tabProp, onNavigate, initialSettingsOpen = false, settings, onSettingsChange, initialStartOpen = false }: TeamProjectHomeProps) {
  const [overrides, setOverrides] = useState<Record<string, ProjectOverride>>({});
  // 시작하기 모달 처음 열기는 첫 화면에서 한 번만 (탭 · 팀을 바꿨다 돌아와도 다시 열리지 않게)
  const [startPending, setStartPending] = useState(initialStartOpen);
  useEffect(() => { if (startPending) setStartPending(false); }, []);
  const [goneProjects, setGoneProjects] = useState<string[]>([]);
  // 설정에서 바꾼 이름 · 내보낸 팀원 · 나간/삭제한 팀을 반영한 목록
  const projects = useMemo(() => projectsProp.filter(p => !goneProjects.includes(p.id)).map(p => {
    const o = overrides[p.id];
    if (!o) return p;
    const course = o.course ?? p.course ?? p.description;
    const about = o.about ?? p.about ?? '';
    const info = o.course !== undefined || o.about !== undefined ? { course, about, description: teamIntro(course, about) } : {};
    return { ...p, ...info, name: o.name ?? p.name, members: p.members?.filter(m => !o.removed?.includes(m.id)) };
  }), [projectsProp, overrides, goneProjects]);
  const [projectIdState, setProjectIdState] = useState(projectsProp[0]?.id);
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
  /** 전체 일정 타임라인에서 끌어 바꾼 마일스톤 기간 (마일스톤 id → 한국 날짜). 홈 단계 목록에도 같이 반영돼요 */
  const [movedMilestones, setMovedMilestones] = useState<Record<string, Partial<ProjectEvent>>>({});
  /** 일정 팝오버 · 수정 팝업에서 지운 일정 · 마일스톤 id */
  const [removedEvents, setRemovedEvents] = useState<string[]>([]);
  const [changes, setChanges] = useState<Record<string, ProjectActivity[]>>({});
  const teamCreate = useTeamCreate();
  const [dialog, setDialog] = useState<{ title: string; content: ReactNode } | null>(null);
  const [creating, setCreating] = useState(false);
  const [settingsOpenState, setSettingsOpenState] = useState(initialSettingsOpen);
  const [settingsTabState, setSettingsTabState] = useState<ProjectSettingsTab>('team');
  // 주소로 관리하면(settings를 넘기면) 그 값을, 아니면 화면 안 상태를 써요
  const controlled = settings !== undefined;
  const settingsOpen = controlled ? settings !== null : settingsOpenState;
  const settingsTab = controlled ? settings ?? 'team' : settingsTabState;
  const closeSettings = () => (controlled ? onSettingsChange?.(null, { replace: true }) : setSettingsOpenState(false));
  // 팀원 관리에서 프로필을 누르면 팀 태스크 관리에서 그 사람 태스크만 보여요
  const [memberFilter, setMemberFilter] = useState<{ projectId: string; memberId: string } | null>(null);
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);
  const notify = (message: string) => setToast({ message, key: Date.now() });
  const project = projects.find((item) => item.id === projectId) ?? projects[0];
  const tasks = project ? changedTasks[project.id] ?? project.tasks : [];
  const show = (title: string, content: ReactNode) => setDialog({ title, content });
  const projectNotices = project ? notices[project.id] ?? initialNoticesFor(project, today) : [];
  const noticeOpen = Boolean(project) && tab === '홈' && noticeOpenFor === project?.id;
  const editing = project && tab === '자료실' && editor?.projectId === project.id ? editor : null;
  function navigate(nextProjectId: string, nextTab: TeamProjectTab) {
    setNoticeOpenFor(null);
    setMemberFilter(null);
    setEditor(null);
    setProjectIdState(nextProjectId);
    setTabState(nextTab);
    onNavigate?.({ projectId: nextProjectId, tab: nextTab });
  }
  const setTab = (next: TeamProjectTab) => { if (project) navigate(project.id, next); };

  /* ── 프로젝트 설정 팝업 ── */
  const me = getCurrentUser().id;
  const setup = useProjectSetupDraft(project?.id);
  const override = project ? overrides[project.id] ?? {} : {};
  const effectiveRules = setup.result?.groundRules ?? setup.editedRules ?? project?.rules ?? [];
  const settingsMembers: SettingsMember[] = project ? getTeamMembers(project.id)
    .filter(m => !override.removed?.includes(m.id))
    .map(m => ({ id: m.id, name: m.name, email: m.email, avatarUrl: m.avatarUrl,
      role: override.leaderId ? (m.id === override.leaderId ? 'leader' : 'member') : m.role })) : [];
  const patch = (id: string, next: Partial<ProjectOverride>) => setOverrides(previous => ({ ...previous, [id]: { ...previous[id], ...next } }));
  const openSettings = (tab: ProjectSettingsTab = 'team') => {
    if (controlled) onSettingsChange?.(tab);
    else { setSettingsTabState(tab); setSettingsOpenState(true); }
  };
  function removeProjectFromView(id: string, message: string) {
    setGoneProjects(previous => [...previous, id]);
    navigate(ALL_PROJECTS_ID, '홈');
    notify(message);
  }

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
    const activity = { id: crypto.randomUUID(), kind, title, detail, author: profile.name, authorAvatarUrl: profile.avatarUrl, time: historyNow };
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
    const before = changedTasks[owner.id];
    setChangedTasks(previous => ({ ...previous,
      [owner.id]: (previous[owner.id] ?? owner.tasks).filter(item => item.id !== task.id),
    }));
    recordActivity(owner.id, '태스크 삭제', task.title);
    // 화면에서 먼저 빼고 DB에서도 지워요 (태스크 상세의 삭제와 같은 함수). 실패하면 다시 보여줘요
    // 로컬 더미 데이터(Storybook)면 화면에서만 지워요
    if (!isLoadedFromSupabase()) return;
    deleteTaskInDb(task.id).catch((error: Error) => {
      setChangedTasks(previous => ({ ...previous, [owner.id]: before ?? owner.tasks }));
      setChanges(previous => ({ ...previous, [owner.id]: (previous[owner.id] ?? []).slice(1) }));
      notify(error.message || '태스크를 삭제하지 못했어요.');
    });
  }

  /** 새 태스크 팝업에서 만든 태스크를 그 팀 보드에 붙여요 (다른 팀을 골랐으면 그 팀 보드에) */
  function addCreatedTask(task: Task) {
    const team = projects.find((item) => item.id === task.teamId);
    if (!team) return;
    const card = toBoardTask(task);
    setChangedTasks((previous) => ({ ...previous, [team.id]: [...(previous[team.id] ?? team.tasks), card] }));
    const activity: ProjectActivity = { id: crypto.randomUUID(), kind: '태스크 추가', title: task.title, author: profile.name, authorAvatarUrl: profile.avatarUrl, time: historyNow };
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

  const showTabAction = tab === '전체 일정' || tab === '팀 태스크 관리';
  const savedSchedule = project ? [...project.schedule, ...(addedEvents[project.id] ?? [])] : [];
  // DB 저장을 도입하기 전에 브라우저에만 저장한 온보딩 단계도 표시해요.
  for (const stage of setup.result?.milestones ?? []) {
    if (!savedSchedule.some(event => event.kind === 'milestone' && event.title === stage.title
      && event.startAt.slice(0, 10) === stage.startDate && event.endAt?.slice(0, 10) === stage.endDate)) {
      savedSchedule.push({ kind: 'milestone', title: stage.title, startAt: stage.startDate, endAt: stage.endDate, allDay: true });
    }
  }
  const schedule = savedSchedule
    .filter(event => !event.id || !removedEvents.includes(event.id))
    .map(event => event.id && movedMilestones[event.id] ? { ...event, ...movedMilestones[event.id] } : event);

  /** 화면에 보이는 일정 고치기 (project.schedule은 처음 불러온 값이라 고친 값을 덮어 보여줘요) */
  const overrideEvent = (id: string, patchValue: Partial<ProjectEvent>) =>
    setMovedMilestones(previous => ({ ...previous, [id]: { ...previous[id], ...patchValue } }));
  /** 마일스톤에 연결된 태스크 "이름 · 담당자" (삭제할 수 없어요 팝업) */
  const milestoneTasks = (milestoneId: string) =>
    getMilestoneTasks(milestoneId).map(t => `${t.title} · ${getUser(t.assigneeId)?.name ?? '담당자 없음'}`);

  /** 일정 추가 (DB에도 저장 · 실패하면 팝업에 알려요) */
  async function addScheduleEvent(input: EventInput) {
    if (!project) return;
    const created = await createEvent(project.id, input);
    setAddedEvents(previous => ({ ...previous, [project.id]: [...(previous[project.id] ?? []), { ...created, kind: 'event', color: project.color }] }));
    recordActivity(project.id, '일정 추가', input.title);
    notify('일정을 추가했어요');
  }
  async function updateScheduleEvent(event: ProjectEvent, input: EventInput) {
    if (!project || !event.id) return;
    await updateEvent(event.id, input);
    overrideEvent(event.id, editedEvent(event, input));
    notify('일정을 수정했어요');
  }
  /** 캘린더 · 타임라인에서 일정을 끌어 옮기기: 화면에 먼저 반영하고 저장해요. 실패하면 되돌리고 알려요 */
  async function moveScheduleEvent(event: ProjectEvent, days: number) {
    if (!event.id || !days) return;
    const id = event.id;
    const before = { startAt: event.startAt, endAt: event.endAt };
    overrideEvent(id, movedEvent(event, days));
    try {
      await moveEvent(id, days);
    } catch {
      overrideEvent(id, before);
      notify('일정을 옮기지 못했어요. 다시 시도해 주세요.');
    }
  }
  async function deleteScheduleItem(event: ProjectEvent) {
    if (!event.id) return;
    if (event.kind === 'milestone') await deleteMilestone(event.id);
    else await deleteEvent(event.id);
    const id = event.id;
    setRemovedEvents(previous => [...previous, id]);
    notify(`${event.kind === 'milestone' ? '마일스톤' : '일정'}을 삭제했어요`);
  }

  /** 마일스톤 기간 바꾸기: 화면에 먼저 반영하고 DB에 저장해요. 실패하면 원래대로 돌리고 알려요 */
  async function moveMilestone(event: ProjectEvent, startAt: string, endAt: string) {
    if (!event.id) return;
    const id = event.id;
    const before = movedMilestones[id];
    setMovedMilestones(previous => ({ ...previous, [id]: { startAt, endAt } }));
    try {
      await updateMilestoneDates(id, startAt, endAt);
    } catch {
      setMovedMilestones(previous => {
        const next = { ...previous };
        if (before) next[id] = before; else delete next[id];
        return next;
      });
      notify('마일스톤 기간을 저장하지 못했어요. 다시 시도해 주세요.');
    }
  }

  return (
    <AppLayout className={styles.page} data-home={projectId !== ALL_PROJECTS_ID && tab === '홈'} sidebar={
      <Sidebar activeMenu="team-project" projects={projects} activeProjectId={projectId}
        userName={profile.name} avatar={<Avatar size="medium" initial={profile.name.charAt(0)} src={profile.avatarUrl ?? undefined} />}
        onMenuSelect={selectMenu} onProjectSelect={selectProject} onProjectCreate={teamCreate.open} />
    }>
      {projectId === ALL_PROJECTS_ID ? <TeamProjectAll projects={projects} tasksByProject={changedTasks}
        today={today} initialView={initialView} onSave={saveTask} onDelete={deleteTask} onCreate={() => setCreating(true)} /> : project ? <main className={styles.main}>
        <header className={styles.header} data-tab-action={showTabAction}>
          <div className={styles.titleBlock}>
          <div className={styles.heading}><h1 className="typo-heading1">{project.name}</h1>
            <MoreMenu label={project.name}>
              <MenuItem label="초대 링크 생성"
                onSelect={() => show('초대 링크 생성', '데모에서는 초대 링크를 발급할 수 없습니다.')} />
              <MenuItem label="프로젝트 설정" onSelect={() => openSettings('team')} />
            </MoreMenu>
          </div>
          {project.description && <p className={styles.subtitle}>{project.description}</p>}
          </div>
          <div className={styles.tabScroll}>
            <Tabs value={tab} onValueChange={(v) => setTab(v as TeamProjectTab)} aria-label="프로젝트 메뉴">
              {tabs.map((name) => <TabItem value={name} key={name}>{name}</TabItem>)}
            </Tabs>
            {showTabAction && <Button icon="plus" onClick={() => setCreating(true)}>새 태스크</Button>}
          </div>
        </header>
        {noticeOpen && <TeamNotice key={'notice-' + project.id} notices={projectNotices} members={noticeMembersFor(project)}
          onNoticesChange={(next) => setNotices(previous => ({ ...previous, [project.id]: next }))}
          onBack={() => setNoticeOpenFor(null)} />}
        {tab === '홈' && !noticeOpen && <ProjectSummary key={'summary-' + project.id} project={{ ...project, tasks }} today={today} show={show} rulesOverride={effectiveRules}
          onDeleteRules={(override.leaderId ? override.leaderId === me : project.myRole === 'leader')
            ? selected => setup.saveRules(effectiveRules.filter((_, index) => !selected.includes(index))) : undefined}
          notice={headlineOf(projectNotices) ?? project.notice} onOpenNotice={() => setNoticeOpenFor(project.id)} onFiles={() => setTab('자료실')}
          milestones={schedule.filter(event => event.kind === 'milestone')} onSetupComplete={result => saveSetupMilestones(project, result)}
          initialStartOpen={startPending} />}
        {((tab === '홈' && !noticeOpen) || tab === '팀 태스크 관리') && <TaskBoard key={tab + project.id + (memberFilter?.memberId ?? '')} management={tab === '팀 태스크 관리'}
          initialAssigneeId={tab === '팀 태스크 관리' && memberFilter?.projectId === project.id ? memberFilter.memberId : undefined} tasks={tasks} today={today} projects={[project]} homeList={tab === '홈'}
          initialView={initialView} onSave={saveTask} onDelete={deleteTask} onCreate={() => setCreating(true)} />}
        {tab === '전체 일정' && <ProjectSchedule key={project.id} today={today}
          events={schedule} onMoveMilestone={moveMilestone}
          team={{ id: project.id, name: project.name, accent: project.color }}
          onAddEvent={addScheduleEvent} onUpdateEvent={updateScheduleEvent} onDeleteItem={deleteScheduleItem}
          onMoveEvent={moveScheduleEvent} milestoneTasks={milestoneTasks} />}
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
      {project && <ProjectSettingsPopup key={'settings-' + project.id} open={settingsOpen} onClose={closeSettings} initialTab={settingsTab}
        onTabChange={t => controlled ? onSettingsChange?.(t, { replace: true }) : setSettingsTabState(t)}
        projectName={project.name} rules={effectiveRules} members={settingsMembers} currentUserId={me}
        projectCourse={project.course ?? project.description} projectAbout={project.about ?? ''}
        onSaveInfo={info => {
          saveTeamInfoInDb(project.id, info).then(({ aboutSaved }) => {
            patch(project.id, aboutSaved ? info : { name: info.name, course: info.course });
            notify(aboutSaved ? '팀 정보를 저장했어요' : '팀 이름 · 수업/소속만 저장했어요. 설명은 서버 준비 후 저장할 수 있어요');
          }).catch((error: Error) => notify(error.message));
        }}
        onSaveRules={rules => { if (setup.saveRules(rules)) notify('그라운드 룰을 저장했어요'); }}
        onShowTasks={memberId => {
          // 주소로 관리하면 화면 이동(설정 없이 새 기록)이 팝업을 닫아요. 뒤로 가기 → 팀원 관리 탭이 다시 열려요
          if (!controlled) setSettingsOpenState(false);
          navigate(project.id, '팀 태스크 관리');
          setMemberFilter({ projectId: project.id, memberId });
        }}
        onTransferLeader={memberId => { patch(project.id, { leaderId: memberId }); notify((settingsMembers.find(m => m.id === memberId)?.name ?? '팀원') + '님이 팀장이 됐어요'); }}
        onRemoveMember={memberId => {
          patch(project.id, { removed: [...(override.removed ?? []), memberId] });
          // 내보낸 팀원이 맡던 태스크는 담당자 없음으로
          setChangedTasks(previous => ({ ...previous, [project.id]: (previous[project.id] ?? project.tasks).map(task =>
            task.assigneeId === memberId ? { ...task, assigneeId: undefined, assignee: '', assigneeAvatarUrl: null } : task) }));
          notify((settingsMembers.find(m => m.id === memberId)?.name ?? '팀원') + '님을 내보냈어요');
        }}
        onLeave={delegateId => { if (delegateId) patch(project.id, { leaderId: delegateId }); removeProjectFromView(project.id, project.name + '에서 나갔어요'); }}
        onDeleteTeam={async () => {
          await deleteTeamInDb(project.id);
          forgetTeam(project.id);
          if (!controlled) setSettingsOpenState(false);
          removeProjectFromView(project.id, project.name + ' 팀을 삭제했어요');
        }} />}
      <ToastBar key={toast?.key} open={toast !== null} message={toast?.message ?? ''} onClose={() => setToast(null)} />
    </AppLayout>
  );
}
